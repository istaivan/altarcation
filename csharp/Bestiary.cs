// ALTARCATION: the bestiary register. (c) 2026 Douglas P. Stoothoff.
//
// C#'s job: CATALOG / SCHEMA. Every creature row of the eighteen works is checked against the register's rules
// (ring 0..8 since v0.95: the realms are 6-8; positive hit points and speed, bite not negative, armour 0..99). JS twin: live/src/twins.js validRow,
// which world.js runs on every row at load (it caught the v0.80 schema still allowing only rings 0..2).
// v0.90: LIVE through [JSExport] on .NET browser-wasm, built by the private SDK in D:\toolchains\dotnet (the browser
// workload would otherwise have landed on C:). Gate: live/src/polyglot.js csharp_register.
using System.Runtime.InteropServices.JavaScript;

namespace Altarcation;

public static partial class Bestiary
{
    public static bool ValidRow(int ring, int hp, double speed, int bite, int armor) =>
        ring is >= 0 and <= 8 && hp > 0 && speed > 0 && bite >= 0 && armor is >= 0 and < 100;   // v0.95: rings 6-8 are the realms

    [JSExport]
    public static bool ValidRowJs(int ring, int hp, double speed, int bite, int armor) => ValidRow(ring, hp, speed, bite, armor);

    // the whole register in one call: rows packed five numbers apiece; returns how many pass
    [JSExport]
    public static int CountValid(double[] rows)
    {
        int n = 0;
        for (int i = 0; i + 4 < rows.Length; i += 5)
            if (ValidRow((int)rows[i], (int)rows[i + 1], rows[i + 2], (int)rows[i + 3], (int)rows[i + 4])) n++;
        return n;
    }

    public static void Main() { }
}
