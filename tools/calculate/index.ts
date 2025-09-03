export default {
  async execute(args: unknown) {
    const { a, b } = (args ?? {}) as {
      a: number;
      b: number;
    };
    if (typeof a !== 'number') {
      throw new Error('calculate: "a" (number) is required');
    }
    if (typeof b !== 'number') {
      throw new Error('calculate: "b" (number) is required');
    }
    const result = a + b;
    return { result };
  },
} satisfies { execute: (args: unknown) => Promise<unknown> | unknown };
