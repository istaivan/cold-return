#include <stdio.h>
#include <fcntl.h>
#include <io.h>
double cr_coast(double,double,double);
double cr_year(double,double);
double cr_speed(double,double,double);
int main(void){
  _setmode(_fileno(stdout), _O_BINARY);
  for(int i=1;i<101;i++) {
    double v[]={cr_year(i,1.2),cr_coast(i,40,1.2),cr_speed(i,i*2,1.2)};
    fwrite(v,sizeof(double),3,stdout);
  }
  return 0;
}
