import { describe, expect, it } from "vitest";

import { customerOptions } from "../lib/customer-options";
import { aguaViva, atacado, mercadoSol } from "./tracked-order-fixtures";

const option = ({ id, name }: { id: string; name: string }) => ({ id, name });

describe("customer filter options", () => {
  it("lists each customer once, sorted by name as in Portuguese", () => {
    const options = customerOptions(
      [mercadoSol, atacado, mercadoSol, aguaViva, atacado],
      undefined,
    );

    expect(options.map(option)).toEqual(
      [aguaViva, atacado, mercadoSol].map(option),
    );
  });

  it("keeps two customers that share a name", () => {
    const namesake = {
      ...mercadoSol,
      id: "20000000-0000-4000-8000-000000000009",
    };

    const options = customerOptions([mercadoSol, namesake], undefined);

    expect(options.map(({ id }) => id).sort()).toEqual(
      [mercadoSol.id, namesake.id].sort(),
    );
  });

  it("does not repeat the selected customer", () => {
    const options = customerOptions([mercadoSol, atacado], atacado.id);

    expect(options.map(option)).toEqual([atacado, mercadoSol].map(option));
  });

  it("lists a selected customer that no loaded order names", () => {
    const options = customerOptions([atacado], mercadoSol.id);

    expect(options).toHaveLength(2);
    expect(options.map(option)).toContainEqual({
      id: mercadoSol.id,
      name: "Cliente selecionado",
    });
  });

  it("is empty before any order is loaded", () => {
    expect(customerOptions([], undefined)).toEqual([]);
  });
});
