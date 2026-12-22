// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;
public class ColdReturnEditorTarget : TargetRules
{
    public ColdReturnEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        bOverrideBuildEnvironment = true;
        ExtraModuleNames.Add("ColdReturn");
    }
}
