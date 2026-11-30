using UnrealBuildTool;

// Core only: the module is the game's grid kernel, not a second game. The kernel source is the page's own
// c/altar_kernel.c, included in place so UBT and clang compile one file. Unity off: plain C, own translation unit.
public class Altarcation : ModuleRules
{
	public Altarcation(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		CppStandard = CppStandardVersion.Cpp20;
		bUseUnity = false;
		PublicDependencyModuleNames.AddRange(new string[] { "Core" });
	}
}
