export {createIntakeSession,sharedIntakeSession,normalizeIntake,prepareIntakeEmail,loadChallenge} from "../../../public/js/dr-intake.mjs";
export type {IntakeFields,IntakeConfig,Widget,Accepted} from "../../../public/js/dr-intake.mjs";
import {validIntakeConfig} from "../../../public/js/dr-intake.mjs";
export const intakeConfig=validIntakeConfig(process.env.NEXT_PUBLIC_DR_API_ORIGIN,process.env.NEXT_PUBLIC_DR_TURNSTILE_SITE_KEY);
