#pragma once

#include "CoreMinimal.h"

// The grid kernel, native. Same rules, same order, same bytes as live/src/twins.js makeKernel() and the wasm
// build of c/altar_kernel.c (tools/parity.mjs holds them together on the page side).
struct ALTARCATION_API FAkKernel
{
	// Load a grid: Cells is W x H, 1 = solid (walls, closed doors, columns).
	static void SetGrid(const TArray<uint8>& Cells, int32 W, int32 H);
	// Distance from (X,Y) along the unit direction (DX,DY) to the first solid cell, capped at MaxD.
	static double Ray(double X, double Y, double DX, double DY, double MaxD);
	// Slide a body of radius R by (DX,DY); Wolfenstein axis-separated.
	static FVector2D Move(double X, double Y, double DX, double DY, double R);
	// Integer damage with distance falloff and stoniness (armour).
	static int32 Damage(int32 Base, int32 Armor, double Dist, int32 Kind);
	// v2.00 CHOROS acoustic wall occlusion count along segment (0..8).
	static int32 LosOcclusion(double X0, double Y0, double X1, double Y1);
	// v2.00 3D trap proximity containment.
	static bool TrapZone(double PX, double PY, double TX, double TY, double Rad);
	// The page's own numbers, checked on module load (an 8 x 8 walled room).
	static bool SelfTest();
};
