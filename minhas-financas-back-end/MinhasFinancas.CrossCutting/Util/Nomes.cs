using System.Globalization;

namespace MinhasFinancas.CrossCutting.Util
{
    public static class Nomes
    {
        private const CompareOptions SemAcentoNemSinal =
            CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace | CompareOptions.IgnoreSymbols;

        /// <summary>Contas antigas têm "Alimentacao" e as novas têm "Alimentação". Os dois nomes valem como o mesmo.</summary>
        public static bool Iguais(string? primeiro, string? segundo) =>
            CultureInfo.InvariantCulture.CompareInfo.Compare(primeiro, segundo, SemAcentoNemSinal) == 0;
    }
}
