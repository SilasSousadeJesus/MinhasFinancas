using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MinhasFinancas.API.Extensions;
using MinhasFinancas.Application.DTOs.Autenticacao;
using MinhasFinancas.Application.DTOs.Usuario;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.Application.ViewModel;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Interfaces;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class AutenticacaoTestes : IAsyncLifetime
{
    private const string Email = "pessoa@exemplo.test";
    private const string Senha = "senha-de-teste";
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private SqliteConnection _ancora = null!;
    private ServiceProvider _servicos = null!;

    public async Task InitializeAsync()
    {
        _ancora = new SqliteConnection(_conexao);
        await _ancora.OpenAsync();

        // Usa a configuração real de autenticação da API, com uma chave que só existe neste teste.
        var configuracao = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["JwtOptions:SecurityKey"] = new string('t', 80),
            ["JwtOptions:Issuer"] = "teste",
            ["JwtOptions:Audience"] = "teste",
            ["JwtOptions:AccessTokenExpiration"] = "60",
            ["JwtOptions:RefreshTokenExpiration"] = "60"
        }).Build();

        var servicos = new ServiceCollection();
        servicos.AddLogging();
        servicos.AddHttpContextAccessor();
        servicos.AddDbContext<ApplicationDbContext>(o => o.UseSqlite(_conexao));
        servicos.AddIdentity<Usuario, IdentityRole>().AddEntityFrameworkStores<ApplicationDbContext>().AddDefaultTokenProviders();
        AuthenticationSetup.AddAuthentication(servicos, configuracao);
        servicos.AddScoped<IAutenticacaoAppService, AutenticacaoAppService>();
        _servicos = servicos.BuildServiceProvider();

        await using var escopo = _servicos.CreateAsyncScope();
        await escopo.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.EnsureCreatedAsync();
        Assert.True((await Cadastrar(escopo.ServiceProvider)).Sucesso);
    }

    public async Task DisposeAsync()
    {
        await _servicos.DisposeAsync();
        await _ancora.DisposeAsync();
    }

    [Fact]
    public async Task CadastroMantemOBloqueioPorTentativasLigado()
    {
        Assert.True((await Usuario()).LockoutEnabled);
    }

    [Fact]
    public async Task BloqueiaNaQuintaSenhaErradaERecusaASenhaCerta()
    {
        for (var tentativa = 1; tentativa < 5; tentativa++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await Entrar("errada")).HttpStatusCode);

        Assert.Equal(HttpStatusCode.TooManyRequests, (await Entrar("errada")).HttpStatusCode);

        var comSenhaCerta = await Entrar(Senha);
        Assert.Equal((false, HttpStatusCode.TooManyRequests), (comSenhaCerta.Sucesso, comSenhaCerta.HttpStatusCode));

        var espera = (await Usuario()).LockoutEnd!.Value - DateTimeOffset.UtcNow;
        Assert.InRange(espera.TotalMinutes, 4, 5);
    }

    [Fact]
    public async Task LiberaDepoisDaEspera()
    {
        for (var tentativa = 0; tentativa < 5; tentativa++) await Entrar("errada");
        await Alterar(u => u.LockoutEnd = DateTimeOffset.UtcNow.AddSeconds(-1));

        Assert.True((await Entrar(Senha)).Sucesso);
    }

    [Fact]
    public async Task EntrarZeraAContagem()
    {
        for (var tentativa = 0; tentativa < 4; tentativa++) await Entrar("errada");
        Assert.True((await Entrar(Senha)).Sucesso);

        Assert.Equal(HttpStatusCode.Unauthorized, (await Entrar("errada")).HttpStatusCode);
    }

    [Fact]
    public async Task ContaAntigaPassaATerBloqueio()
    {
        await Alterar(u => u.LockoutEnabled = false);

        for (var tentativa = 0; tentativa < 5; tentativa++) await Entrar("errada");

        Assert.Equal(HttpStatusCode.TooManyRequests, (await Entrar(Senha)).HttpStatusCode);
    }

    [Fact]
    public async Task EntraComOEmailNovoDepoisDeEditar()
    {
        await using (var escopo = _servicos.CreateAsyncScope())
        {
            var id = (await Usuario()).Id;
            var edicao = new EditarUsuarioDTO { Nome = "Pessoa", Email = "novo@exemplo.test" };
            Assert.True((await Servico(escopo.ServiceProvider).EditarUsuario(id, edicao)).Sucesso);
        }

        Assert.True((await Entrar(Senha, "novo@exemplo.test")).Sucesso);
    }

    [Fact]
    public async Task AlterarSoONomeMantemOEmailENaoDevolveAsCredenciais()
    {
        await using var escopo = _servicos.CreateAsyncScope();
        var retorno = await Servico(escopo.ServiceProvider).EditarUsuario((await Usuario()).Id, new EditarUsuarioDTO { Nome = " Nome novo " });

        Assert.True(retorno.Sucesso);
        Assert.Equal(("Nome novo", Email), ((await Usuario()).Nome, (await Usuario()).Email));
        Assert.DoesNotContain("PasswordHash", System.Text.Json.JsonSerializer.Serialize((object?)retorno.Dados));
    }

    private async Task<RetornoGenerico> Entrar(string senha, string email = Email)
    {
        await using var escopo = _servicos.CreateAsyncScope();
        escopo.ServiceProvider.GetRequiredService<IHttpContextAccessor>().HttpContext = new DefaultHttpContext { RequestServices = escopo.ServiceProvider };
        return await escopo.ServiceProvider.GetRequiredService<IAutenticacaoAppService>().Login(new LoginDTO { Email = email, Senha = senha });
    }

    private async Task<Usuario> Usuario()
    {
        await using var escopo = _servicos.CreateAsyncScope();
        return await escopo.ServiceProvider.GetRequiredService<ApplicationDbContext>().Users.AsNoTracking().SingleAsync();
    }

    private async Task Alterar(Action<Usuario> mudanca)
    {
        await using var escopo = _servicos.CreateAsyncScope();
        var db = escopo.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        mudanca(await db.Users.SingleAsync());
        await db.SaveChangesAsync();
    }

    private static Task<RetornoGenerico> Cadastrar(IServiceProvider servicos) =>
        Servico(servicos).Cadastrar(new CadastrarUsuarioDTO { Nome = "Pessoa", Email = Email, Senha = Senha, ConfirmacaoSenha = Senha });

    private static UsuarioAppService Servico(IServiceProvider servicos) => new(
        servicos.GetRequiredService<UserManager<Usuario>>(),
        Mock.Of<ICategoriaRepository>(),
        null!,
        Mock.Of<IUsuarioRepository>(),
        Mock.Of<IBemMaterialRepository>(),
        Mock.Of<IPerfilFinanceiroInicialService>());
}
