// ALTARCATION — the pop-up-book fold curve, baked at COMPILE time. (c) 2026 Douglas P. Stoothoff.
//
// D's job (ldc2 -betterC): CTFE. The 64-entry table a creature's paper hinge follows as it folds up off the floor
// (past vertical, an overshoot, a settle) is computed by the COMPILER: `static immutable TABLE = gen()` runs gen()
// at compile time, so the module ships only the 64 finished floats. exp and cos are written out as series so the
// table needs no runtime library at all (betterC). JS twin: live/src/twins.js POPUP_TABLE (gate tolerance 1e-6).
module popup;

@safe pure nothrow @nogc:

double cexp(double x)
{
    double s = 1, t = 1;
    foreach (k; 1 .. 60) { t *= x / k; s += t; }
    return s;
}

double ccos(double x)
{
    double s = 1, t = 1;
    foreach (k; 1 .. 40) { t *= -x * x / ((2.0 * k - 1) * (2.0 * k)); s += t; }
    return s;
}

float[64] gen()
{
    float[64] t;
    foreach (i; 0 .. 64)
    {
        const double x = i / 63.0;
        const double settle = 1 - cexp(-6 * x) * ccos(9 * x);
        t[i] = cast(float)((3.141592653589793 / 2) * settle);
    }
    return t;
}

static immutable float[64] TABLE = gen();   // evaluated by the compiler, not at run time

extern (C) float popup_angle(int i)
{
    return (i >= 0 && i < 64) ? TABLE[i] : 0.0f;
}
