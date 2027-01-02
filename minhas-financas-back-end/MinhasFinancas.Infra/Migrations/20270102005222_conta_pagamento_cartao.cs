using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MinhasFinancas.Infra.Migrations
{
    /// <inheritdoc />
    public partial class conta_pagamento_cartao : Migration
    {
        // Liga o cartão quando o nome digitado corresponde a uma única conta do mesmo usuário.
        // Os demais ficam sem conta, e o texto original é preservado.
        public const string LigarContasPeloNome = """
            UPDATE Cartao
            SET ContaPagamentoId = (
                SELECT MIN(Conta.Id) FROM Conta
                WHERE Conta.UsuarioId = Cartao.UsuarioId
                    AND LOWER(TRIM(Conta.NomeConta)) = LOWER(TRIM(Cartao.ContaPadraoPagamento)))
            WHERE TRIM(ContaPadraoPagamento) <> ''
                AND (
                    SELECT COUNT(*) FROM Conta
                    WHERE Conta.UsuarioId = Cartao.UsuarioId
                        AND LOWER(TRIM(Conta.NomeConta)) = LOWER(TRIM(Cartao.ContaPadraoPagamento))) = 1;
            """;

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ContaPagamentoId",
                table: "Cartao",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.CreateIndex(
                name: "IX_Cartao_ContaPagamentoId",
                table: "Cartao",
                column: "ContaPagamentoId");

            migrationBuilder.AddForeignKey(
                name: "FK_Cartao_Conta_ContaPagamentoId",
                table: "Cartao",
                column: "ContaPagamentoId",
                principalTable: "Conta",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.Sql(LigarContasPeloNome);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cartao_Conta_ContaPagamentoId",
                table: "Cartao");

            migrationBuilder.DropIndex(
                name: "IX_Cartao_ContaPagamentoId",
                table: "Cartao");

            migrationBuilder.DropColumn(
                name: "ContaPagamentoId",
                table: "Cartao");
        }
    }
}
