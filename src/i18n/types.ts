import type { en } from "./messages/en";

export type MessageTree = {
  readonly [key: string]: string | MessageTree;
};

/** Converts a literal source catalog into a same-key, string-valued schema. */
export type MessageSchema<T> = {
  readonly [Key in keyof T]: T[Key] extends string
    ? string
    : T[Key] extends Record<string, unknown>
      ? MessageSchema<T[Key]>
      : never;
};

export type Messages = MessageSchema<typeof en>;

type LeafPath<T> = {
  [Key in keyof T & string]: T[Key] extends string
    ? Key
    : T[Key] extends Record<string, unknown>
      ? `${Key}.${LeafPath<T[Key]>}`
      : never;
}[keyof T & string];

export type MessageKey = LeafPath<typeof en>;

type ValueAtPath<T, Path extends string> = Path extends `${infer Head}.${infer Tail}`
  ? Head extends keyof T
    ? ValueAtPath<T[Head], Tail>
    : never
  : Path extends keyof T
    ? T[Path]
    : never;

type ExtractPlaceholder<Source extends string> =
  Source extends `${string}{${infer Name}}${infer Rest}`
    ? Name | ExtractPlaceholder<Rest>
    : never;

export type InterpolationValue = string | number | bigint;

export type MessageParameterName<Key extends MessageKey> = ExtractPlaceholder<
  ValueAtPath<typeof en, Key> & string
>;

export type MessageParameters<Key extends MessageKey> = Record<
  MessageParameterName<Key>,
  InterpolationValue
>;

export type TranslateArguments<Key extends MessageKey> =
  [MessageParameterName<Key>] extends [never]
    ? [parameters?: Record<string, never>]
    : [parameters: MessageParameters<Key>];
