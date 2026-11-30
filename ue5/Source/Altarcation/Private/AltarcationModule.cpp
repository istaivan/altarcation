#include "Modules/ModuleManager.h"
#include "AkKernel.h"

// On load the module runs the kernel's own room through the native build and checks the page's answers.
class FAltarcationModule : public FDefaultGameModuleImpl
{
public:
	virtual void StartupModule() override
	{
		const bool bAgrees = FAkKernel::SelfTest();
		UE_LOG(LogTemp, Log, TEXT("ALTARCATION kernel: %s"), bAgrees ? TEXT("agrees with the page") : TEXT("DISAGREES with the page"));
	}
};

IMPLEMENT_PRIMARY_GAME_MODULE(FAltarcationModule, Altarcation, "Altarcation");
