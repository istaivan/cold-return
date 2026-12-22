// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;
public class ColdReturnTarget : TargetRules
{
    public ColdReturnTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        bOverrideBuildEnvironment = true;
        ExtraModuleNames.Add("ColdReturn");
    }
}
