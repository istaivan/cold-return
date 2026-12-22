// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;

public class ColdReturn : ModuleRules
{
	public ColdReturn(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		// Private/orbit_kernel.c is a byte-identical copy of tools/wasm/orbit_kernel.c, the C99 orbit solver the
		// browser runs as wasm32 (clang). tools/ue5_check.mjs holds the two to the same sha256.
		CStandard = CStandardVersion.C99;
		CppStandard = CppStandardVersion.Cpp20;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore" });
	}
}
