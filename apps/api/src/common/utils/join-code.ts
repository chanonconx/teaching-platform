import { randomInt } from 'crypto';

/** ชุดตัวอักษรที่ตัด 0 O 1 I ออกเพื่อไม่ให้สับสน */
export const JOIN_CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const JOIN_CODE_LENGTH = 6;

export function generateJoinCode(): string {
  let code = '';
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) {
    code += JOIN_CODE_CHARSET[randomInt(JOIN_CODE_CHARSET.length)];
  }
  return code;
}

export function normalizeJoinCode(input: string): string {
  return (input ?? '').trim().toUpperCase();
}
