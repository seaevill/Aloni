/** A typed value that is not acceptable (a missing day, a quantity that is not a number). The screen turns it into its own hint; any OTHER error from the same save is a refused write and goes to `useSubmit(true)` (hata-143i/143k). */
export class InvalidInput extends Error {}
