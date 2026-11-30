#include "AkKernel.h"

// The page's kernel, compiled here unchanged.
#include "../../../../c/altar_kernel.c"

void FAkKernel::SetGrid(const TArray<uint8>& Cells, int32 W, int32 H)
{
	const int32 CW = FMath::Clamp(W, 1, AK_MAX), CH = FMath::Clamp(H, 1, AK_MAX);
	unsigned char* G = ak_cells();
	for (int32 I = 0; I < AK_MAX * AK_MAX; ++I) G[I] = 0;
	for (int32 Y = 0; Y < CH; ++Y)
		for (int32 X = 0; X < CW; ++X)
			G[Y * AK_MAX + X] = Cells.IsValidIndex(Y * W + X) ? Cells[Y * W + X] : 1;
	ak_set_size(CW, CH);
}

double FAkKernel::Ray(double X, double Y, double DX, double DY, double MaxD) { return ak_ray(X, Y, DX, DY, MaxD); }

FVector2D FAkKernel::Move(double X, double Y, double DX, double DY, double R)
{
	ak_move(X, Y, DX, DY, R);
	const double* O = ak_out();
	return FVector2D(O[0], O[1]);
}

int32 FAkKernel::Damage(int32 Base, int32 Armor, double Dist, int32 Kind) { return ak_damage(Base, Armor, Dist, Kind); }

int32 FAkKernel::LosOcclusion(double X0, double Y0, double X1, double Y1) { return ak_los_occlusion(X0, Y0, X1, Y1); }

bool FAkKernel::TrapZone(double PX, double PY, double TX, double TY, double Rad) { return ak_trap_zone(PX, PY, TX, TY, Rad) != 0; }

bool FAkKernel::SelfTest()
{
	// the same room c/altar_kernel.c's AK_SELFTEST builds: an 8 x 8 ring of wall
	TArray<uint8> Cells;
	Cells.SetNumZeroed(64);
	for (int32 I = 0; I < 8; ++I) { Cells[I] = 1; Cells[56 + I] = 1; Cells[I * 8] = 1; Cells[I * 8 + 7] = 1; }
	SetGrid(Cells, 8, 8);
	const bool bRay = Ray(4.5, 4.5, 1, 0, 50) == 2.5;
	const FVector2D M = Move(1.5, 4.5, -1, 0, 0.3);
	const bool bMove = M.X == 1.5 && M.Y == 4.5;
	const bool bDamage = Damage(16, 25, 6.0, 0) == 9;
	const bool bOcc = LosOcclusion(2.5, 2.5, 5.5, 5.5) == 0 && LosOcclusion(2.5, 2.5, 9.5, 2.5) >= 1;
	const bool bTrap = TrapZone(3.0, 4.0, 3.5, 4.0, 0.8) && !TrapZone(3.0, 4.0, 5.0, 4.0, 0.8);
	return bRay && bMove && bDamage && bOcc && bTrap;
}
