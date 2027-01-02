using System.Net;

namespace MinhasFinancas.Application.Services
{
    internal static class ExclusaoImpedida
    {
        public static RetornoGenerico Criar(int lancamentos, string alvo)
        {
            var mensagem = lancamentos == 1
                ? $"1 lançamento usa {alvo}. Mude ou exclua esse lançamento antes."
                : $"{lancamentos} lançamentos usam {alvo}. Mude ou exclua esses lançamentos antes.";

            return new RetornoGenerico(false, mensagem, mensagem, HttpStatusCode.BadRequest);
        }
    }
}
