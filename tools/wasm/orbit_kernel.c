/* AU, solar masses, Julian years. Shared with ColdReturn's Blueprint library. */
#if defined(__wasm__)
#define ROOT(x) __builtin_sqrt(x)
#else
#include <math.h>
#define ROOT(x) sqrt(x)
#endif
double cr_year(double a, double mass) {
    return a > 0 && mass > 0 ? ROOT(a*a*a/mass) : 0;
}
double cr_coast(double r1, double r2, double mass) {
    return cr_year((r1+r2)*0.5,mass)*0.5;
}
double cr_speed(double r, double a, double mass) {
    const double x = mass*(2.0/r - 1.0/a);
    return x>0 ? 29.78469183*ROOT(x) : 0;
}
