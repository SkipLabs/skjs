export type MutualA<T> = { v: MutualA<MutualB<T>>; w: T };
export type MutualB<T> = { v: MutualB<MutualA<T>>; w: T };
