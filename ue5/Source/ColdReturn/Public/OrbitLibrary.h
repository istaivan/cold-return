#pragma once
#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "OrbitLibrary.generated.h"

UCLASS()
class COLDRETURN_API UOrbitLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintPure, Category="Cold Return")
    static double TransferYears(double FromAU, double ToAU, double SolarMass);
    UFUNCTION(BlueprintPure, Category="Cold Return")
    static double OrbitYears(double AU, double SolarMass);
    UFUNCTION(BlueprintPure, Category="Cold Return")
    static double SpeedKms(double RadiusAU, double SemimajorAU, double SolarMass);
};
