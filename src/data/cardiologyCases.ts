import type { CardiologyCase } from './cardiologyCategories';
import { CARDIOLOGY_CASES_PART_1 } from './cardiologyCasesPart1';
import { CARDIOLOGY_CASES_PART_2 } from './cardiologyCasesPart2';
import { CARDIOLOGY_BATCH_A_IHD } from './cardiologyBatchA_IHD';
import { CARDIOLOGY_BATCH_B_AMI } from './cardiologyBatchB_AMI';
import { CARDIOLOGY_BATCH_C_HF_ARR } from './cardiologyBatchC_HF_Arr';
import { CARDIOLOGY_BATCH_D1_HTN_VALV } from './cardiologyBatchD1_HtnValv';
import { CARDIOLOGY_BATCH_D2_CMP_MYO_IE } from './cardiologyBatchD2_CmpMyoIE';
import { enrichCardioCaseLabs } from './cardiologyLabCompletion';
import { enrichCardioCaseEcg } from './cardiologyEcgData';

export const CARDIOLOGY_CASES: CardiologyCase[] = [
  ...CARDIOLOGY_CASES_PART_1,
  ...CARDIOLOGY_CASES_PART_2,
  ...CARDIOLOGY_BATCH_A_IHD,
  ...CARDIOLOGY_BATCH_B_AMI,
  ...CARDIOLOGY_BATCH_C_HF_ARR,
  ...CARDIOLOGY_BATCH_D1_HTN_VALV,
  ...CARDIOLOGY_BATCH_D2_CMP_MYO_IE,
].map(enrichCardioCaseLabs).map(enrichCardioCaseEcg);

export {
  CARDIOLOGY_CASES_PART_1,
  CARDIOLOGY_CASES_PART_2,
  CARDIOLOGY_BATCH_A_IHD,
  CARDIOLOGY_BATCH_B_AMI,
  CARDIOLOGY_BATCH_C_HF_ARR,
  CARDIOLOGY_BATCH_D1_HTN_VALV,
  CARDIOLOGY_BATCH_D2_CMP_MYO_IE,
};
