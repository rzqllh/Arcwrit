/**
 * The shared YAML editor (src/utils/edit-yaml.ts), with its errors turned into
 * PresetErrors so that preset commands report the same codes and messages.
 */
import { PresetError } from './errors.js';
export declare const settingText: (filePath: string, source: string, key: string) => string | null;
export declare const changeSettings: (filePath: string, source: string, changes: Record<string, string | null>, options?: import("../../utils/edit-yaml.js").ChangeOptions | undefined) => string;
export declare const replaceSetting: (filePath: string, source: string, key: string, newKey: string, value: string) => string;
/** For YAML that's valid but that OpenSpec doesn't know how to edit. */
export declare function cannotEdit(filePath: string): PresetError;
//# sourceMappingURL=edit-yaml.d.ts.map