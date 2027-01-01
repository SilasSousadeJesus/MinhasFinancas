namespace MinhasFinancas.Application.DTOs.Lancamento
{
    public class EfetivarLancamentosDTO
    {
        public List<Guid> LancamentoIds { get; set; } = new();

        // Conta de onde o valor saiu ou entrou. Sem ela, vale a conta vinculada a cada lançamento.
        public Guid? ContaId { get; set; }

        // Pagamento em dinheiro ou fora das contas cadastradas: nenhum saldo é alterado.
        public bool SemConta { get; set; }
    }

    public class DesfazerEfetivacaoDTO
    {
        public List<Guid> LancamentoIds { get; set; } = new();
    }
}
