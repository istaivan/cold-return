#include "OrbitLibrary.h"
extern "C" {
    double cr_year(double,double);
    double cr_coast(double,double,double);
    double cr_speed(double,double,double);
}
double UOrbitLibrary::TransferYears(double A,double B,double M) { return cr_coast(A,B,M); }
double UOrbitLibrary::OrbitYears(double A,double M) { return cr_year(A,M); }
double UOrbitLibrary::SpeedKms(double R,double A,double M) { return cr_speed(R,A,M); }
