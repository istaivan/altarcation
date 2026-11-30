
#define ICALL_TABLE_corlib 1

static int corlib_icall_indexes [] = {
    /* 0 */ 130,
    /* 1 */ 137,
    /* 2 */ 138,
    /* 3 */ 139,
    /* 4 */ 140,
    /* 5 */ 141,
    /* 6 */ 142,
    /* 7 */ 143,
    /* 8 */ 145,
    /* 9 */ 171,
    /* 10 */ 172,
    /* 11 */ 173,
    /* 12 */ 190,
    /* 13 */ 191,
    /* 14 */ 194,
    /* 15 */ 195,
    /* 16 */ 196,
    /* 17 */ 256,
    /* 18 */ 259,
    /* 19 */ 287,
    /* 20 */ 288,
    /* 21 */ 290,
    /* 22 */ 292,
    /* 23 */ 296,
    /* 24 */ 298,
    /* 25 */ 303,
    /* 26 */ 311,
    /* 27 */ 312,
    /* 28 */ 313,
    /* 29 */ 376,
    /* 30 */ 383,
    /* 31 */ 384,
    /* 32 */ 388,
    /* 33 */ 437,
    /* 34 */ 442,
    /* 35 */ 445,
    /* 36 */ 447,
    /* 37 */ 452,
    /* 38 */ 453,
    /* 39 */ 455,
    /* 40 */ 456,
    /* 41 */ 460,
    /* 42 */ 461,
    /* 43 */ 463,
    /* 44 */ 464,
    /* 45 */ 467,
    /* 46 */ 468,
    /* 47 */ 469,
    /* 48 */ 472,
    /* 49 */ 474,
    /* 50 */ 476,
    /* 51 */ 478,
    /* 52 */ 487,
    /* 53 */ 539,
    /* 54 */ 541,
    /* 55 */ 543,
    /* 56 */ 553,
    /* 57 */ 554,
    /* 58 */ 555,
    /* 59 */ 557,
    /* 60 */ 560,
    /* 61 */ 561,
    /* 62 */ 562,
    /* 63 */ 563,
    /* 64 */ 570,
    /* 65 */ 571,
    /* 66 */ 572,
    /* 67 */ 576,
    /* 68 */ 577,
    /* 69 */ 579,
    /* 70 */ 691,
    /* 71 */ 833,
    /* 72 */ 834,
    /* 73 */ 3948,
    /* 74 */ 3949,
    /* 75 */ 3951,
    /* 76 */ 3952,
    /* 77 */ 3953,
    /* 78 */ 3954,
    /* 79 */ 3956,
    /* 80 */ 3957,
    /* 81 */ 3958,
    /* 82 */ 3970,
    /* 83 */ 3972,
    /* 84 */ 3976,
    /* 85 */ 3978,
    /* 86 */ 3980,
    /* 87 */ 4031,
    /* 88 */ 4032,
    /* 89 */ 4034,
    /* 90 */ 4035,
    /* 91 */ 4036,
    /* 92 */ 4037,
    /* 93 */ 4038,
    /* 94 */ 4040,
    /* 95 */ 4042,
    /* 96 */ 4519,
    /* 97 */ 4522,
    /* 98 */ 4524,
    /* 99 */ 4525,
    /* 100 */ 4526,
    /* 101 */ 4914,
    /* 102 */ 4915,
    /* 103 */ 4916,
    /* 104 */ 4932,
    /* 105 */ 4933,
    /* 106 */ 4934,
    /* 107 */ 5033,
    /* 108 */ 5042,
    /* 109 */ 5043,
    /* 110 */ 5044,
    /* 111 */ 5045,
    /* 112 */ 5172,
    /* 113 */ 5174,
    /* 114 */ 5194,
    /* 115 */ 5208,
    /* 116 */ 5214,
    /* 117 */ 5221,
    /* 118 */ 5232,
    /* 119 */ 5235,
    /* 120 */ 5251,
    /* 121 */ 5322,
    /* 122 */ 5324,
    /* 123 */ 5330,
    /* 124 */ 5338,
    /* 125 */ 5356,
    /* 126 */ 5357,
    /* 127 */ 5365,
    /* 128 */ 5367,
    /* 129 */ 5373,
    /* 130 */ 5374,
    /* 131 */ 5377,
    /* 132 */ 5381,
    /* 133 */ 5387,
    /* 134 */ 5388,
    /* 135 */ 5395,
    /* 136 */ 5397,
    /* 137 */ 5408,
    /* 138 */ 5411,
    /* 139 */ 5412,
    /* 140 */ 5413,
    /* 141 */ 5423,
    /* 142 */ 5432,
    /* 143 */ 5437,
    /* 144 */ 5438,
    /* 145 */ 5439,
    /* 146 */ 5455,
    /* 147 */ 5457,
    /* 148 */ 5470,
    /* 149 */ 5504,
    /* 150 */ 5526,
    /* 151 */ 5527,
    /* 152 */ 5910,
    /* 153 */ 5964,
    /* 154 */ 5965,
    /* 155 */ 6094,
    /* 156 */ 6095,
    /* 157 */ 6099,
    /* 158 */ 6102,
    /* 159 */ 6141,
    /* 160 */ 6566,
    /* 161 */ 6570,
    /* 162 */ 6580,
    /* 163 */ 6615,
    /* 164 */ 6616,
    /* 165 */ 6918,
    /* 166 */ 6939,
    /* 167 */ 6941,
    /* 168 */ 6943
};

void ves_icall_System_Array_InternalCreate (int, int, int, int, int); 
int ves_icall_System_Array_GetCorElementTypeOfElementTypeInternal (int); 
int ves_icall_System_Array_CanChangePrimitive (int, int, int); 
int ves_icall_System_Array_FastCopy (int, int, int, int, int); 
int ves_icall_System_Array_GetLengthInternal_raw (int, int, int); 
int ves_icall_System_Array_GetLowerBoundInternal_raw (int, int, int); 
void ves_icall_System_Array_GetGenericValue_icall (int, int, int); 
void ves_icall_System_Array_GetValueImpl_raw (int, int, int, int); 
void ves_icall_System_Array_SetValueRelaxedImpl_raw (int, int, int, int); 
void ves_icall_System_Runtime_RuntimeImports_ZeroMemory (int, int); 
void ves_icall_System_Runtime_RuntimeImports_Memmove (int, int, int); 
void ves_icall_System_Buffer_BulkMoveWithWriteBarrier (int, int, int, int); 
int ves_icall_System_Delegate_CreateDelegate_internal_raw (int, int, int, int, int); 
int ves_icall_System_Delegate_GetVirtualMethod_internal_raw (int, int); 
void ves_icall_System_Enum_GetEnumValuesAndNames_raw (int, int, int, int); 
int ves_icall_System_Enum_InternalGetCorElementType (int); 
void ves_icall_System_Enum_InternalGetUnderlyingType_raw (int, int, int); 
int ves_icall_System_Environment_get_ProcessorCount (); 
void ves_icall_System_Environment_FailFast_raw (int, int, int, int); 
void ves_icall_System_GC_register_ephemeron_array_raw (int, int); 
int ves_icall_System_GC_get_ephemeron_tombstone_raw (int); 
void ves_icall_System_GC_SuppressFinalize_raw (int, int); 
void ves_icall_System_GC_ReRegisterForFinalize_raw (int, int); 
void ves_icall_System_GC_GetGCMemoryInfo (int, int, int, int, int, int); 
int ves_icall_System_GC_AllocPinnedArray_raw (int, int, int); 
int ves_icall_System_Object_MemberwiseClone_raw (int, int); 
double ves_icall_System_Math_Ceiling (double); 
double ves_icall_System_Math_Sqrt (double); 
double ves_icall_System_Math_ModF (double, int); 
int ves_icall_RuntimeMethodHandle_GetFunctionPointer_raw (int, int); 
void ves_icall_RuntimeMethodHandle_ReboxFromNullable_raw (int, int, int); 
void ves_icall_RuntimeMethodHandle_ReboxToNullable_raw (int, int, int, int); 
void ves_icall_RuntimeType_GetParentType_raw (int, int, int); 
int ves_icall_RuntimeType_GetCorrespondingInflatedMethod_raw (int, int, int); 
void ves_icall_RuntimeType_make_array_type_raw (int, int, int, int); 
void ves_icall_RuntimeType_make_byref_type_raw (int, int, int); 
void ves_icall_RuntimeType_make_pointer_type_raw (int, int, int); 
void ves_icall_RuntimeType_MakeGenericType_raw (int, int, int, int); 
int ves_icall_RuntimeType_GetMethodsByName_native_raw (int, int, int, int, int); 
int ves_icall_RuntimeType_GetPropertiesByName_native_raw (int, int, int, int, int); 
int ves_icall_RuntimeType_GetConstructors_native_raw (int, int, int); 
int ves_icall_System_RuntimeType_CreateInstanceInternal_raw (int, int); 
void ves_icall_RuntimeType_GetDeclaringMethod_raw (int, int, int); 
void ves_icall_System_RuntimeType_getFullName_raw (int, int, int, int, int); 
void ves_icall_RuntimeType_GetGenericArgumentsInternal_raw (int, int, int, int); 
int ves_icall_RuntimeType_GetGenericParameterPosition (int); 
int ves_icall_RuntimeType_GetEvents_native_raw (int, int, int, int); 
int ves_icall_RuntimeType_GetFields_native_raw (int, int, int, int, int); 
void ves_icall_RuntimeType_GetInterfaces_raw (int, int, int); 
void ves_icall_RuntimeType_GetDeclaringType_raw (int, int, int); 
void ves_icall_RuntimeType_GetName_raw (int, int, int); 
void ves_icall_RuntimeType_GetNamespace_raw (int, int, int); 
int ves_icall_RuntimeType_FunctionPointerReturnAndParameterTypes_raw (int, int); 
int ves_icall_RuntimeTypeHandle_GetAttributes (int); 
int ves_icall_RuntimeTypeHandle_GetMetadataToken_raw (int, int); 
void ves_icall_RuntimeTypeHandle_GetGenericTypeDefinition_impl_raw (int, int, int); 
int ves_icall_RuntimeTypeHandle_GetCorElementType (int); 
int ves_icall_RuntimeTypeHandle_HasInstantiation (int); 
int ves_icall_RuntimeTypeHandle_IsInstanceOfType_raw (int, int, int); 
int ves_icall_RuntimeTypeHandle_HasReferences_raw (int, int); 
int ves_icall_RuntimeTypeHandle_GetArrayRank_raw (int, int); 
void ves_icall_RuntimeTypeHandle_GetAssembly_raw (int, int, int); 
void ves_icall_RuntimeTypeHandle_GetElementType_raw (int, int, int); 
void ves_icall_RuntimeTypeHandle_GetModule_raw (int, int, int); 
int ves_icall_RuntimeTypeHandle_type_is_assignable_from_raw (int, int, int); 
int ves_icall_RuntimeTypeHandle_IsGenericTypeDefinition (int); 
int ves_icall_RuntimeTypeHandle_GetGenericParameterInfo_raw (int, int); 
int ves_icall_RuntimeTypeHandle_is_subclass_of_raw (int, int, int); 
int ves_icall_RuntimeTypeHandle_IsByRefLike_raw (int, int); 
int ves_icall_System_String_FastAllocateString_raw (int, int); 
int ves_icall_System_Type_internal_from_handle_raw (int, int); 
int ves_icall_System_ValueType_InternalGetHashCode_raw (int, int, int); 
int ves_icall_System_ValueType_Equals_raw (int, int, int, int); 
int ves_icall_System_Threading_Interlocked_CompareExchange_Int (int, int, int); 
void ves_icall_System_Threading_Interlocked_CompareExchange_Object (int, int, int, int); 
int ves_icall_System_Threading_Interlocked_Decrement_Int (int); 
int ves_icall_System_Threading_Interlocked_Increment_Int (int); 
int ves_icall_System_Threading_Interlocked_Exchange_Int (int, int); 
void ves_icall_System_Threading_Interlocked_Exchange_Object (int, int, int); 
int64_t ves_icall_System_Threading_Interlocked_CompareExchange_Long (int, int64_t, int64_t); 
int64_t ves_icall_System_Threading_Interlocked_Exchange_Long (int, int64_t); 
int ves_icall_System_Threading_Interlocked_Add_Int (int, int); 
void ves_icall_System_Threading_Monitor_Monitor_Enter_raw (int, int); 
void mono_monitor_exit_icall_raw (int, int); 
void ves_icall_System_Threading_Monitor_Monitor_pulse_all_raw (int, int); 
int ves_icall_System_Threading_Monitor_Monitor_wait_raw (int, int, int, int); 
void ves_icall_System_Threading_Monitor_Monitor_try_enter_with_atomic_var_raw (int, int, int, int, int); 
void ves_icall_System_Threading_Thread_InitInternal_raw (int, int); 
int ves_icall_System_Threading_Thread_GetCurrentThread (); 
void ves_icall_System_Threading_InternalThread_Thread_free_internal_raw (int, int); 
int ves_icall_System_Threading_Thread_GetState_raw (int, int); 
void ves_icall_System_Threading_Thread_SetState_raw (int, int, int); 
void ves_icall_System_Threading_Thread_ClrState_raw (int, int, int); 
void ves_icall_System_Threading_Thread_SetName_icall_raw (int, int, int, int); 
int ves_icall_System_Threading_Thread_YieldInternal (); 
void ves_icall_System_Threading_Thread_SetPriority_raw (int, int, int); 
void ves_icall_System_Runtime_Loader_AssemblyLoadContext_PrepareForAssemblyLoadContextRelease_raw (int, int, int); 
int ves_icall_System_Runtime_Loader_AssemblyLoadContext_GetLoadContextForAssembly_raw (int, int); 
int ves_icall_System_Runtime_Loader_AssemblyLoadContext_InternalLoadFile_raw (int, int, int, int); 
int ves_icall_System_Runtime_Loader_AssemblyLoadContext_InternalInitializeNativeALC_raw (int, int, int, int, int); 
int ves_icall_System_Runtime_Loader_AssemblyLoadContext_InternalLoadFromStream_raw (int, int, int, int, int, int); 
int ves_icall_System_GCHandle_InternalAlloc_raw (int, int, int); 
void ves_icall_System_GCHandle_InternalFree_raw (int, int); 
int ves_icall_System_GCHandle_InternalGet_raw (int, int); 
int ves_icall_System_Runtime_InteropServices_Marshal_GetLastPInvokeError (); 
void ves_icall_System_Runtime_InteropServices_Marshal_SetLastPInvokeError (int); 
void ves_icall_System_Runtime_InteropServices_Marshal_StructureToPtr_raw (int, int, int, int); 
int ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_InternalGetHashCode_raw (int, int); 
int ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_GetUninitializedObjectInternal_raw (int, int); 
int ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_GetSpanDataFrom_raw (int, int, int, int); 
int ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_SufficientExecutionStack (); 
int ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_InternalBox_raw (int, int, int); 
int ves_icall_System_Reflection_Assembly_GetEntryAssembly_raw (int); 
int ves_icall_System_Reflection_Assembly_InternalLoad_raw (int, int, int, int); 
int ves_icall_System_Reflection_AssemblyName_GetNativeName (int); 
int ves_icall_MonoCustomAttrs_GetCustomAttributesInternal_raw (int, int, int, int); 
int ves_icall_MonoCustomAttrs_GetCustomAttributesDataInternal_raw (int, int); 
int ves_icall_MonoCustomAttrs_IsDefinedInternal_raw (int, int, int); 
int ves_icall_System_Reflection_FieldInfo_internal_from_handle_type_raw (int, int, int); 
int ves_icall_System_Reflection_FieldInfo_get_marshal_info_raw (int, int); 
int ves_icall_System_Reflection_LoaderAllocatorScout_Destroy (int); 
void ves_icall_System_Reflection_RuntimeAssembly_GetInfo_raw (int, int, int, int); 
void ves_icall_System_Reflection_Assembly_GetManifestModuleInternal_raw (int, int, int); 
void ves_icall_System_Reflection_RuntimeCustomAttributeData_ResolveArgumentsInternal_raw (int, int, int, int, int, int, int); 
void ves_icall_RuntimeEventInfo_get_event_info_raw (int, int, int); 
int ves_icall_reflection_get_token_raw (int, int); 
int ves_icall_System_Reflection_EventInfo_internal_from_handle_type_raw (int, int, int); 
int ves_icall_RuntimeFieldInfo_ResolveType_raw (int, int); 
int ves_icall_RuntimeFieldInfo_GetParentType_raw (int, int, int); 
int ves_icall_RuntimeFieldInfo_GetFieldOffset_raw (int, int); 
int ves_icall_RuntimeFieldInfo_GetValueInternal_raw (int, int, int); 
int ves_icall_RuntimeFieldInfo_GetRawConstantValue_raw (int, int); 
int ves_icall_reflection_get_token_raw (int, int); 
void ves_icall_get_method_info_raw (int, int, int); 
int ves_icall_get_method_attributes (int); 
int ves_icall_System_Reflection_MonoMethodInfo_get_parameter_info_raw (int, int, int); 
int ves_icall_System_MonoMethodInfo_get_retval_marshal_raw (int, int); 
int ves_icall_System_Reflection_RuntimeMethodInfo_GetMethodFromHandleInternalType_native_raw (int, int, int, int); 
int ves_icall_RuntimeMethodInfo_get_name_raw (int, int); 
int ves_icall_RuntimeMethodInfo_get_base_method_raw (int, int, int); 
int ves_icall_reflection_get_token_raw (int, int); 
int ves_icall_InternalInvoke_raw (int, int, int, int, int); 
void ves_icall_RuntimeMethodInfo_GetPInvoke_raw (int, int, int, int, int); 
int ves_icall_RuntimeMethodInfo_GetGenericArguments_raw (int, int); 
int ves_icall_RuntimeMethodInfo_get_IsGenericMethodDefinition_raw (int, int); 
int ves_icall_RuntimeMethodInfo_get_IsGenericMethod_raw (int, int); 
void ves_icall_InvokeClassConstructor_raw (int, int); 
int ves_icall_InternalInvoke_raw (int, int, int, int, int); 
int ves_icall_reflection_get_token_raw (int, int); 
void ves_icall_RuntimePropertyInfo_get_property_info_raw (int, int, int, int); 
int ves_icall_reflection_get_token_raw (int, int); 
int ves_icall_System_Reflection_RuntimePropertyInfo_internal_from_handle_type_raw (int, int, int); 
void ves_icall_DynamicMethod_create_dynamic_method_raw (int, int, int, int, int); 
void ves_icall_AssemblyBuilder_basic_init_raw (int, int); 
void ves_icall_AssemblyBuilder_UpdateNativeCustomAttributes_raw (int, int); 
void ves_icall_ModuleBuilder_basic_init_raw (int, int); 
void ves_icall_ModuleBuilder_set_wrappers_type_raw (int, int, int); 
int ves_icall_ModuleBuilder_getToken_raw (int, int, int, int); 
void ves_icall_ModuleBuilder_RegisterToken_raw (int, int, int, int); 
int ves_icall_TypeBuilder_create_runtime_class_raw (int, int); 
int ves_icall_System_Diagnostics_Debugger_IsAttached_internal (); 
int ves_icall_System_Diagnostics_StackFrame_GetFrameInfo (int, int, int, int, int, int, int, int); 
void ves_icall_System_Diagnostics_StackTrace_GetTrace (int, int, int, int); 
void ves_icall_System_Diagnostics_Tracing_NativeRuntimeEventSource_LogWaitHandleWaitStart (int, int, int); 
void ves_icall_System_Diagnostics_Tracing_NativeRuntimeEventSource_LogWaitHandleWaitStop (int); 
int ves_icall_Mono_RuntimeClassHandle_GetTypeFromClass (int); 
void ves_icall_Mono_RuntimeGPtrArrayHandle_GPtrArrayFree (int); 
int ves_icall_Mono_SafeStringMarshal_StringToUtf8 (int); 
void ves_icall_Mono_SafeStringMarshal_GFree (int);

static void *corlib_icall_funcs [] = {
    /* 0:130 */ ves_icall_System_Array_InternalCreate,
    /* 1:137 */ ves_icall_System_Array_GetCorElementTypeOfElementTypeInternal,
    /* 2:138 */ ves_icall_System_Array_CanChangePrimitive,
    /* 3:139 */ ves_icall_System_Array_FastCopy,
    /* 4:140 */ ves_icall_System_Array_GetLengthInternal_raw,
    /* 5:141 */ ves_icall_System_Array_GetLowerBoundInternal_raw,
    /* 6:142 */ ves_icall_System_Array_GetGenericValue_icall,
    /* 7:143 */ ves_icall_System_Array_GetValueImpl_raw,
    /* 8:145 */ ves_icall_System_Array_SetValueRelaxedImpl_raw,
    /* 9:171 */ ves_icall_System_Runtime_RuntimeImports_ZeroMemory,
    /* 10:172 */ ves_icall_System_Runtime_RuntimeImports_Memmove,
    /* 11:173 */ ves_icall_System_Buffer_BulkMoveWithWriteBarrier,
    /* 12:190 */ ves_icall_System_Delegate_CreateDelegate_internal_raw,
    /* 13:191 */ ves_icall_System_Delegate_GetVirtualMethod_internal_raw,
    /* 14:194 */ ves_icall_System_Enum_GetEnumValuesAndNames_raw,
    /* 15:195 */ ves_icall_System_Enum_InternalGetCorElementType,
    /* 16:196 */ ves_icall_System_Enum_InternalGetUnderlyingType_raw,
    /* 17:256 */ ves_icall_System_Environment_get_ProcessorCount,
    /* 18:259 */ ves_icall_System_Environment_FailFast_raw,
    /* 19:287 */ ves_icall_System_GC_register_ephemeron_array_raw,
    /* 20:288 */ ves_icall_System_GC_get_ephemeron_tombstone_raw,
    /* 21:290 */ ves_icall_System_GC_SuppressFinalize_raw,
    /* 22:292 */ ves_icall_System_GC_ReRegisterForFinalize_raw,
    /* 23:296 */ ves_icall_System_GC_GetGCMemoryInfo,
    /* 24:298 */ ves_icall_System_GC_AllocPinnedArray_raw,
    /* 25:303 */ ves_icall_System_Object_MemberwiseClone_raw,
    /* 26:311 */ ves_icall_System_Math_Ceiling,
    /* 27:312 */ ves_icall_System_Math_Sqrt,
    /* 28:313 */ ves_icall_System_Math_ModF,
    /* 29:376 */ ves_icall_RuntimeMethodHandle_GetFunctionPointer_raw,
    /* 30:383 */ ves_icall_RuntimeMethodHandle_ReboxFromNullable_raw,
    /* 31:384 */ ves_icall_RuntimeMethodHandle_ReboxToNullable_raw,
    /* 32:388 */ ves_icall_RuntimeType_GetParentType_raw,
    /* 33:437 */ ves_icall_RuntimeType_GetCorrespondingInflatedMethod_raw,
    /* 34:442 */ ves_icall_RuntimeType_make_array_type_raw,
    /* 35:445 */ ves_icall_RuntimeType_make_byref_type_raw,
    /* 36:447 */ ves_icall_RuntimeType_make_pointer_type_raw,
    /* 37:452 */ ves_icall_RuntimeType_MakeGenericType_raw,
    /* 38:453 */ ves_icall_RuntimeType_GetMethodsByName_native_raw,
    /* 39:455 */ ves_icall_RuntimeType_GetPropertiesByName_native_raw,
    /* 40:456 */ ves_icall_RuntimeType_GetConstructors_native_raw,
    /* 41:460 */ ves_icall_System_RuntimeType_CreateInstanceInternal_raw,
    /* 42:461 */ ves_icall_RuntimeType_GetDeclaringMethod_raw,
    /* 43:463 */ ves_icall_System_RuntimeType_getFullName_raw,
    /* 44:464 */ ves_icall_RuntimeType_GetGenericArgumentsInternal_raw,
    /* 45:467 */ ves_icall_RuntimeType_GetGenericParameterPosition,
    /* 46:468 */ ves_icall_RuntimeType_GetEvents_native_raw,
    /* 47:469 */ ves_icall_RuntimeType_GetFields_native_raw,
    /* 48:472 */ ves_icall_RuntimeType_GetInterfaces_raw,
    /* 49:474 */ ves_icall_RuntimeType_GetDeclaringType_raw,
    /* 50:476 */ ves_icall_RuntimeType_GetName_raw,
    /* 51:478 */ ves_icall_RuntimeType_GetNamespace_raw,
    /* 52:487 */ ves_icall_RuntimeType_FunctionPointerReturnAndParameterTypes_raw,
    /* 53:539 */ ves_icall_RuntimeTypeHandle_GetAttributes,
    /* 54:541 */ ves_icall_RuntimeTypeHandle_GetMetadataToken_raw,
    /* 55:543 */ ves_icall_RuntimeTypeHandle_GetGenericTypeDefinition_impl_raw,
    /* 56:553 */ ves_icall_RuntimeTypeHandle_GetCorElementType,
    /* 57:554 */ ves_icall_RuntimeTypeHandle_HasInstantiation,
    /* 58:555 */ ves_icall_RuntimeTypeHandle_IsInstanceOfType_raw,
    /* 59:557 */ ves_icall_RuntimeTypeHandle_HasReferences_raw,
    /* 60:560 */ ves_icall_RuntimeTypeHandle_GetArrayRank_raw,
    /* 61:561 */ ves_icall_RuntimeTypeHandle_GetAssembly_raw,
    /* 62:562 */ ves_icall_RuntimeTypeHandle_GetElementType_raw,
    /* 63:563 */ ves_icall_RuntimeTypeHandle_GetModule_raw,
    /* 64:570 */ ves_icall_RuntimeTypeHandle_type_is_assignable_from_raw,
    /* 65:571 */ ves_icall_RuntimeTypeHandle_IsGenericTypeDefinition,
    /* 66:572 */ ves_icall_RuntimeTypeHandle_GetGenericParameterInfo_raw,
    /* 67:576 */ ves_icall_RuntimeTypeHandle_is_subclass_of_raw,
    /* 68:577 */ ves_icall_RuntimeTypeHandle_IsByRefLike_raw,
    /* 69:579 */ ves_icall_System_String_FastAllocateString_raw,
    /* 70:691 */ ves_icall_System_Type_internal_from_handle_raw,
    /* 71:833 */ ves_icall_System_ValueType_InternalGetHashCode_raw,
    /* 72:834 */ ves_icall_System_ValueType_Equals_raw,
    /* 73:3948 */ ves_icall_System_Threading_Interlocked_CompareExchange_Int,
    /* 74:3949 */ ves_icall_System_Threading_Interlocked_CompareExchange_Object,
    /* 75:3951 */ ves_icall_System_Threading_Interlocked_Decrement_Int,
    /* 76:3952 */ ves_icall_System_Threading_Interlocked_Increment_Int,
    /* 77:3953 */ ves_icall_System_Threading_Interlocked_Exchange_Int,
    /* 78:3954 */ ves_icall_System_Threading_Interlocked_Exchange_Object,
    /* 79:3956 */ ves_icall_System_Threading_Interlocked_CompareExchange_Long,
    /* 80:3957 */ ves_icall_System_Threading_Interlocked_Exchange_Long,
    /* 81:3958 */ ves_icall_System_Threading_Interlocked_Add_Int,
    /* 82:3970 */ ves_icall_System_Threading_Monitor_Monitor_Enter_raw,
    /* 83:3972 */ mono_monitor_exit_icall_raw,
    /* 84:3976 */ ves_icall_System_Threading_Monitor_Monitor_pulse_all_raw,
    /* 85:3978 */ ves_icall_System_Threading_Monitor_Monitor_wait_raw,
    /* 86:3980 */ ves_icall_System_Threading_Monitor_Monitor_try_enter_with_atomic_var_raw,
    /* 87:4031 */ ves_icall_System_Threading_Thread_InitInternal_raw,
    /* 88:4032 */ ves_icall_System_Threading_Thread_GetCurrentThread,
    /* 89:4034 */ ves_icall_System_Threading_InternalThread_Thread_free_internal_raw,
    /* 90:4035 */ ves_icall_System_Threading_Thread_GetState_raw,
    /* 91:4036 */ ves_icall_System_Threading_Thread_SetState_raw,
    /* 92:4037 */ ves_icall_System_Threading_Thread_ClrState_raw,
    /* 93:4038 */ ves_icall_System_Threading_Thread_SetName_icall_raw,
    /* 94:4040 */ ves_icall_System_Threading_Thread_YieldInternal,
    /* 95:4042 */ ves_icall_System_Threading_Thread_SetPriority_raw,
    /* 96:4519 */ ves_icall_System_Runtime_Loader_AssemblyLoadContext_PrepareForAssemblyLoadContextRelease_raw,
    /* 97:4522 */ ves_icall_System_Runtime_Loader_AssemblyLoadContext_GetLoadContextForAssembly_raw,
    /* 98:4524 */ ves_icall_System_Runtime_Loader_AssemblyLoadContext_InternalLoadFile_raw,
    /* 99:4525 */ ves_icall_System_Runtime_Loader_AssemblyLoadContext_InternalInitializeNativeALC_raw,
    /* 100:4526 */ ves_icall_System_Runtime_Loader_AssemblyLoadContext_InternalLoadFromStream_raw,
    /* 101:4914 */ ves_icall_System_GCHandle_InternalAlloc_raw,
    /* 102:4915 */ ves_icall_System_GCHandle_InternalFree_raw,
    /* 103:4916 */ ves_icall_System_GCHandle_InternalGet_raw,
    /* 104:4932 */ ves_icall_System_Runtime_InteropServices_Marshal_GetLastPInvokeError,
    /* 105:4933 */ ves_icall_System_Runtime_InteropServices_Marshal_SetLastPInvokeError,
    /* 106:4934 */ ves_icall_System_Runtime_InteropServices_Marshal_StructureToPtr_raw,
    /* 107:5033 */ ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_InternalGetHashCode_raw,
    /* 108:5042 */ ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_GetUninitializedObjectInternal_raw,
    /* 109:5043 */ ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_GetSpanDataFrom_raw,
    /* 110:5044 */ ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_SufficientExecutionStack,
    /* 111:5045 */ ves_icall_System_Runtime_CompilerServices_RuntimeHelpers_InternalBox_raw,
    /* 112:5172 */ ves_icall_System_Reflection_Assembly_GetEntryAssembly_raw,
    /* 113:5174 */ ves_icall_System_Reflection_Assembly_InternalLoad_raw,
    /* 114:5194 */ ves_icall_System_Reflection_AssemblyName_GetNativeName,
    /* 115:5208 */ ves_icall_MonoCustomAttrs_GetCustomAttributesInternal_raw,
    /* 116:5214 */ ves_icall_MonoCustomAttrs_GetCustomAttributesDataInternal_raw,
    /* 117:5221 */ ves_icall_MonoCustomAttrs_IsDefinedInternal_raw,
    /* 118:5232 */ ves_icall_System_Reflection_FieldInfo_internal_from_handle_type_raw,
    /* 119:5235 */ ves_icall_System_Reflection_FieldInfo_get_marshal_info_raw,
    /* 120:5251 */ ves_icall_System_Reflection_LoaderAllocatorScout_Destroy,
    /* 121:5322 */ ves_icall_System_Reflection_RuntimeAssembly_GetInfo_raw,
    /* 122:5324 */ ves_icall_System_Reflection_Assembly_GetManifestModuleInternal_raw,
    /* 123:5330 */ ves_icall_System_Reflection_RuntimeCustomAttributeData_ResolveArgumentsInternal_raw,
    /* 124:5338 */ ves_icall_RuntimeEventInfo_get_event_info_raw,
    /* 125:5356 */ ves_icall_reflection_get_token_raw,
    /* 126:5357 */ ves_icall_System_Reflection_EventInfo_internal_from_handle_type_raw,
    /* 127:5365 */ ves_icall_RuntimeFieldInfo_ResolveType_raw,
    /* 128:5367 */ ves_icall_RuntimeFieldInfo_GetParentType_raw,
    /* 129:5373 */ ves_icall_RuntimeFieldInfo_GetFieldOffset_raw,
    /* 130:5374 */ ves_icall_RuntimeFieldInfo_GetValueInternal_raw,
    /* 131:5377 */ ves_icall_RuntimeFieldInfo_GetRawConstantValue_raw,
    /* 132:5381 */ ves_icall_reflection_get_token_raw,
    /* 133:5387 */ ves_icall_get_method_info_raw,
    /* 134:5388 */ ves_icall_get_method_attributes,
    /* 135:5395 */ ves_icall_System_Reflection_MonoMethodInfo_get_parameter_info_raw,
    /* 136:5397 */ ves_icall_System_MonoMethodInfo_get_retval_marshal_raw,
    /* 137:5408 */ ves_icall_System_Reflection_RuntimeMethodInfo_GetMethodFromHandleInternalType_native_raw,
    /* 138:5411 */ ves_icall_RuntimeMethodInfo_get_name_raw,
    /* 139:5412 */ ves_icall_RuntimeMethodInfo_get_base_method_raw,
    /* 140:5413 */ ves_icall_reflection_get_token_raw,
    /* 141:5423 */ ves_icall_InternalInvoke_raw,
    /* 142:5432 */ ves_icall_RuntimeMethodInfo_GetPInvoke_raw,
    /* 143:5437 */ ves_icall_RuntimeMethodInfo_GetGenericArguments_raw,
    /* 144:5438 */ ves_icall_RuntimeMethodInfo_get_IsGenericMethodDefinition_raw,
    /* 145:5439 */ ves_icall_RuntimeMethodInfo_get_IsGenericMethod_raw,
    /* 146:5455 */ ves_icall_InvokeClassConstructor_raw,
    /* 147:5457 */ ves_icall_InternalInvoke_raw,
    /* 148:5470 */ ves_icall_reflection_get_token_raw,
    /* 149:5504 */ ves_icall_RuntimePropertyInfo_get_property_info_raw,
    /* 150:5526 */ ves_icall_reflection_get_token_raw,
    /* 151:5527 */ ves_icall_System_Reflection_RuntimePropertyInfo_internal_from_handle_type_raw,
    /* 152:5910 */ ves_icall_DynamicMethod_create_dynamic_method_raw,
    /* 153:5964 */ ves_icall_AssemblyBuilder_basic_init_raw,
    /* 154:5965 */ ves_icall_AssemblyBuilder_UpdateNativeCustomAttributes_raw,
    /* 155:6094 */ ves_icall_ModuleBuilder_basic_init_raw,
    /* 156:6095 */ ves_icall_ModuleBuilder_set_wrappers_type_raw,
    /* 157:6099 */ ves_icall_ModuleBuilder_getToken_raw,
    /* 158:6102 */ ves_icall_ModuleBuilder_RegisterToken_raw,
    /* 159:6141 */ ves_icall_TypeBuilder_create_runtime_class_raw,
    /* 160:6566 */ ves_icall_System_Diagnostics_Debugger_IsAttached_internal,
    /* 161:6570 */ ves_icall_System_Diagnostics_StackFrame_GetFrameInfo,
    /* 162:6580 */ ves_icall_System_Diagnostics_StackTrace_GetTrace,
    /* 163:6615 */ ves_icall_System_Diagnostics_Tracing_NativeRuntimeEventSource_LogWaitHandleWaitStart,
    /* 164:6616 */ ves_icall_System_Diagnostics_Tracing_NativeRuntimeEventSource_LogWaitHandleWaitStop,
    /* 165:6918 */ ves_icall_Mono_RuntimeClassHandle_GetTypeFromClass,
    /* 166:6939 */ ves_icall_Mono_RuntimeGPtrArrayHandle_GPtrArrayFree,
    /* 167:6941 */ ves_icall_Mono_SafeStringMarshal_StringToUtf8,
    /* 168:6943 */ ves_icall_Mono_SafeStringMarshal_GFree
};

static uint8_t corlib_icall_flags [] = {
    /* 0:130 */ 0,
    /* 1:137 */ 0,
    /* 2:138 */ 0,
    /* 3:139 */ 0,
    /* 4:140 */ 4,
    /* 5:141 */ 4,
    /* 6:142 */ 0,
    /* 7:143 */ 4,
    /* 8:145 */ 4,
    /* 9:171 */ 0,
    /* 10:172 */ 0,
    /* 11:173 */ 0,
    /* 12:190 */ 4,
    /* 13:191 */ 4,
    /* 14:194 */ 4,
    /* 15:195 */ 0,
    /* 16:196 */ 4,
    /* 17:256 */ 0,
    /* 18:259 */ 4,
    /* 19:287 */ 4,
    /* 20:288 */ 4,
    /* 21:290 */ 4,
    /* 22:292 */ 4,
    /* 23:296 */ 0,
    /* 24:298 */ 4,
    /* 25:303 */ 4,
    /* 26:311 */ 0,
    /* 27:312 */ 0,
    /* 28:313 */ 0,
    /* 29:376 */ 4,
    /* 30:383 */ 4,
    /* 31:384 */ 4,
    /* 32:388 */ 4,
    /* 33:437 */ 4,
    /* 34:442 */ 4,
    /* 35:445 */ 4,
    /* 36:447 */ 4,
    /* 37:452 */ 4,
    /* 38:453 */ 4,
    /* 39:455 */ 4,
    /* 40:456 */ 4,
    /* 41:460 */ 4,
    /* 42:461 */ 4,
    /* 43:463 */ 4,
    /* 44:464 */ 4,
    /* 45:467 */ 0,
    /* 46:468 */ 4,
    /* 47:469 */ 4,
    /* 48:472 */ 4,
    /* 49:474 */ 4,
    /* 50:476 */ 4,
    /* 51:478 */ 4,
    /* 52:487 */ 4,
    /* 53:539 */ 0,
    /* 54:541 */ 4,
    /* 55:543 */ 4,
    /* 56:553 */ 0,
    /* 57:554 */ 0,
    /* 58:555 */ 4,
    /* 59:557 */ 4,
    /* 60:560 */ 4,
    /* 61:561 */ 4,
    /* 62:562 */ 4,
    /* 63:563 */ 4,
    /* 64:570 */ 4,
    /* 65:571 */ 0,
    /* 66:572 */ 4,
    /* 67:576 */ 4,
    /* 68:577 */ 4,
    /* 69:579 */ 4,
    /* 70:691 */ 4,
    /* 71:833 */ 4,
    /* 72:834 */ 4,
    /* 73:3948 */ 0,
    /* 74:3949 */ 0,
    /* 75:3951 */ 0,
    /* 76:3952 */ 0,
    /* 77:3953 */ 0,
    /* 78:3954 */ 0,
    /* 79:3956 */ 0,
    /* 80:3957 */ 0,
    /* 81:3958 */ 0,
    /* 82:3970 */ 4,
    /* 83:3972 */ 4,
    /* 84:3976 */ 4,
    /* 85:3978 */ 4,
    /* 86:3980 */ 4,
    /* 87:4031 */ 4,
    /* 88:4032 */ 0,
    /* 89:4034 */ 4,
    /* 90:4035 */ 4,
    /* 91:4036 */ 4,
    /* 92:4037 */ 4,
    /* 93:4038 */ 4,
    /* 94:4040 */ 0,
    /* 95:4042 */ 4,
    /* 96:4519 */ 4,
    /* 97:4522 */ 4,
    /* 98:4524 */ 4,
    /* 99:4525 */ 4,
    /* 100:4526 */ 4,
    /* 101:4914 */ 4,
    /* 102:4915 */ 4,
    /* 103:4916 */ 4,
    /* 104:4932 */ 0,
    /* 105:4933 */ 0,
    /* 106:4934 */ 4,
    /* 107:5033 */ 4,
    /* 108:5042 */ 4,
    /* 109:5043 */ 4,
    /* 110:5044 */ 0,
    /* 111:5045 */ 4,
    /* 112:5172 */ 4,
    /* 113:5174 */ 4,
    /* 114:5194 */ 0,
    /* 115:5208 */ 4,
    /* 116:5214 */ 4,
    /* 117:5221 */ 4,
    /* 118:5232 */ 4,
    /* 119:5235 */ 4,
    /* 120:5251 */ 0,
    /* 121:5322 */ 4,
    /* 122:5324 */ 4,
    /* 123:5330 */ 4,
    /* 124:5338 */ 4,
    /* 125:5356 */ 4,
    /* 126:5357 */ 4,
    /* 127:5365 */ 4,
    /* 128:5367 */ 4,
    /* 129:5373 */ 4,
    /* 130:5374 */ 4,
    /* 131:5377 */ 4,
    /* 132:5381 */ 4,
    /* 133:5387 */ 4,
    /* 134:5388 */ 0,
    /* 135:5395 */ 4,
    /* 136:5397 */ 4,
    /* 137:5408 */ 4,
    /* 138:5411 */ 4,
    /* 139:5412 */ 4,
    /* 140:5413 */ 4,
    /* 141:5423 */ 4,
    /* 142:5432 */ 4,
    /* 143:5437 */ 4,
    /* 144:5438 */ 4,
    /* 145:5439 */ 4,
    /* 146:5455 */ 4,
    /* 147:5457 */ 4,
    /* 148:5470 */ 4,
    /* 149:5504 */ 4,
    /* 150:5526 */ 4,
    /* 151:5527 */ 4,
    /* 152:5910 */ 4,
    /* 153:5964 */ 4,
    /* 154:5965 */ 4,
    /* 155:6094 */ 4,
    /* 156:6095 */ 4,
    /* 157:6099 */ 4,
    /* 158:6102 */ 4,
    /* 159:6141 */ 4,
    /* 160:6566 */ 0,
    /* 161:6570 */ 0,
    /* 162:6580 */ 0,
    /* 163:6615 */ 0,
    /* 164:6616 */ 0,
    /* 165:6918 */ 0,
    /* 166:6939 */ 0,
    /* 167:6941 */ 0,
    /* 168:6943 */ 0
};
