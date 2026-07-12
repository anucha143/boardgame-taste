import { CatalogInputError } from "./errors";

export function parseCatalogInput<T>(parse: () => T): T {
  try {
    return parse();
  } catch (error) {
    throw new CatalogInputError(error);
  }
}

