using MinhasFinancas.Domain.Services.AnaliseFinanceira.Enums;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    /// <summary>Explicação da nota para a tela de Saúde financeira. Não participa do cálculo do MF Score.</summary>
    public class LeituraSaudeFinanceira
    {
        /// <summary>Notas dos meses encerrados, da mais antiga para a mais recente, sem o mês de referência.</summary>
        public List<NotaMensalMfScore> Historico { get; set; } = [];
        public int AnoReferencia { get; set; }
        public int MesReferencia { get; set; }
        /// <summary>Diferença para a última nota do histórico. Nula se ela usou outra versão do modelo.</summary>
        public int? Variacao { get; set; }
        public List<AreaSaudeFinanceira> Areas { get; set; } = [];
        /// <summary>Áreas que mais tiram pontos da nota, em ordem de prioridade.</summary>
        public List<CodigoPilarMfScoreFinanceiro> PorOndeComecar { get; set; } = [];
        public List<DescontoMfScore> Descontos { get; set; } = [];
        /// <summary>O que falta para os descontos fecharem com a nota final, por causa do arredondamento do modelo.</summary>
        public decimal AjusteArredondamento { get; set; }
        public AtrasoSaudeFinanceira? Atraso { get; set; }
        public decimal LimiteRendaComprometida { get; set; }
        public List<RendaComprometidaNoPrazo> RendaComprometida { get; set; } = [];
        public bool PossuiLancamentos { get; set; }
        public bool PossuiBensOuDividas { get; set; }
        public bool PerfilCompleto { get; set; }
    }

    public class NotaMensalMfScore
    {
        public int Ano { get; set; }
        public int Mes { get; set; }
        public int Nota { get; set; }
        public string VersaoModelo { get; set; } = string.Empty;
    }

    public class AreaSaudeFinanceira
    {
        public CodigoPilarMfScoreFinanceiro Codigo { get; set; }
        public string Nome { get; set; } = string.Empty;
        public decimal Peso { get; set; }
        public int Nota { get; set; }
        public string Situacao { get; set; } = string.Empty;
        public int PontosPerdidos { get; set; }
        /// <summary>Título curto da ação.</summary>
        public string Passo { get; set; } = string.Empty;
        public string Frase { get; set; } = string.Empty;
        public string Acao { get; set; } = string.Empty;
        public DestinoAcaoSaudeFinanceira Destino { get; set; }
        public List<NumeroSaudeFinanceira> Numeros { get; set; } = [];
    }

    public class NumeroSaudeFinanceira
    {
        public string Nome { get; set; } = string.Empty;
        public string Valor { get; set; } = string.Empty;
        public string Nota { get; set; } = string.Empty;
        /// <summary>Nulo quando não há o que classificar.</summary>
        public StatusIndicadorFinanceiro? Status { get; set; }
        public string Situacao { get; set; } = string.Empty;
        /// <summary>Preenchimento da barra, de 0 a 100. Nulo quando a barra não se aplica.</summary>
        public decimal? Barra { get; set; }
        /// <summary>Posição da meta ou do limite na barra, de 0 a 100.</summary>
        public decimal? Marcador { get; set; }
    }

    public class DescontoMfScore
    {
        public string Descricao { get; set; } = string.Empty;
        public decimal Pontos { get; set; }
    }

    public class AtrasoSaudeFinanceira
    {
        public int Dias { get; set; }
        public decimal Valor { get; set; }
        public decimal Pontos { get; set; }
    }

    public class RendaComprometidaNoPrazo
    {
        public string Prazo { get; set; } = string.Empty;
        /// <summary>Nulo quando não há receita prevista no prazo.</summary>
        public decimal? Percentual { get; set; }
        public decimal Obrigacoes { get; set; }
        public decimal ReceitaPrevista { get; set; }
    }
}
