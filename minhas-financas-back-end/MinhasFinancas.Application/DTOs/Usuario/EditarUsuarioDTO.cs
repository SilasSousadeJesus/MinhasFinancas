using System.ComponentModel.DataAnnotations;

namespace MinhasFinancas.Application.DTOs.Usuario
{
    public class EditarUsuarioDTO
    {
        [Required(ErrorMessage = "Informe o nome.")]
        [StringLength(20, ErrorMessage = "O nome deve ter de 2 a 20 caracteres.", MinimumLength = 2)]
        public string Nome { get; set; } = string.Empty;
        /// <summary>Sem valor, o e-mail atual continua.</summary>
        public string? Email { get; set; }
    }
}
