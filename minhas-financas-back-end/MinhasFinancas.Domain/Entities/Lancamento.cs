using MinhasFinancas.CrossCutting.Util.Enum;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MinhasFinancas.Domain.Entities
{
    public class Lancamento
    {
        [Key]
        public Guid Id { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Valor { get; set; } = decimal.Zero;
        public string Descricao { get; set; } = string.Empty;
        public string Observacao { get; set; } = string.Empty;
        public DateTime DataVencimento { get; set; }
        public DateTime DataLancamento { get; set; }
        public DateTime? DataEfetivacao { get; set; }

        public Lancamento Copiar() => (Lancamento)MemberwiseClone();

        internal Lancamento CopiarComoPendente()
        {
            var copia = Copiar();
            copia.StatusLancamento = EnumStatusLancamento.Pendente;
            copia.DataEfetivacao = null;
            copia.ContaSaldoAplicadaId = null;
            copia.ValorSaldoAplicado = null;
            return copia;
        }

        // Conta que teve o saldo alterado por este lançamento e o valor somado a ela (negativo nas despesas).
        // Vazios quando o lançamento não alterou saldo, inclusive nos efetivados antes desta regra.
        public Guid? ContaSaldoAplicadaId { get; private set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal? ValorSaldoAplicado { get; private set; }

        [NotMapped]
        public bool EstaEfetivado =>
            StatusLancamento is EnumStatusLancamento.Pago or EnumStatusLancamento.Recebido;

        public void AplicarSaldoNaConta(Guid? contaId)
        {
            var alteraSaldo = EstaEfetivado
                && contaId.HasValue && contaId != Guid.Empty
                && Tipo is EnumTipoLancamento.Receita or EnumTipoLancamento.Despesa;

            ContaSaldoAplicadaId = alteraSaldo ? contaId : null;
            ValorSaldoAplicado = alteraSaldo
                ? Tipo == EnumTipoLancamento.Receita ? Valor : -Valor
                : null;
        }

        /// <summary>Define o efeito no saldo depois de uma edição, a partir de como o lançamento estava antes.</summary>
        public void AtualizarSaldoAplicado(Lancamento anterior)
        {
            if (!anterior.EstaEfetivado)
            {
                AplicarSaldoNaConta(ContaId);
                return;
            }

            // Um pagamento que não alterou saldo continua assim, para não mexer no passado.
            if (!anterior.ContaSaldoAplicadaId.HasValue)
            {
                AplicarSaldoNaConta(null);
                return;
            }

            var trocouDeConta = ContaId.HasValue && ContaId != anterior.ContaId;
            AplicarSaldoNaConta(trocouDeConta ? ContaId : anterior.ContaSaldoAplicadaId);
        }
        public Guid? GrupoParcelamentoId { get; set; }
        public int? NumeroParcela { get; set; }
        public int? TotalParcelas { get; set; }
        public Guid? GrupoLancamentoProgramadoId { get; set; }
        public EnumTipoProgramacaoLancamento? TipoProgramacao { get; set; }
        public int? NumeroDiaUtil { get; set; }
 
        // ENUM
        public EnumStatusLancamento StatusLancamento { get; set; }
        public EnumTipoFrequenciaLancamento FrequenciaLancamento { get; set; }
        public EnumTipoLancamento Tipo { get; set; }

        // Vinculos funcionais a que o lançamento esta relacionado
        public EnumVinculoLancamento Vinculo { get; set; }

        [ForeignKey("ContaId")]
        public Guid? ContaId { get; set; }
        public virtual Conta? Conta { get; set; }

        [ForeignKey("CartaoId")]
        public Guid? CartaoId { get; set; }
        public virtual Cartao? Cartao { get; set; }


        // RELACIONAMENTO
        [ForeignKey("UsuarioId")]
        public string? UsuarioId { get; set; }

        [ForeignKey("CategoriaId")]
        public Guid? CategoriaId { get; set; }
        public virtual Categoria? Categoria { get; set; }

        [ForeignKey("SubCategoriaId")]
        public Guid? SubCategoriaId { get; set; }
        public virtual SubCategoria? SubCategoria { get; set; }

        public virtual List<LancamentoFixo>? LancamentosFixo { get; set; }
        public virtual List<LancamentoParcelado>? LancamentoParcelado { get; set; }

    }
}
