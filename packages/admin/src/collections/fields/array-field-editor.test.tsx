import { renderToStaticMarkup } from "react-dom/server";
import { useForm } from "react-hook-form";
import { expect, it } from "vitest";
import { ArrayFieldEditor } from "./array-field-editor.js";

it("renders standalone array controls and their accessible description in a document editor", () => {
  function ProductOptions() {
    const { control } = useForm<Record<string, unknown>>({
      defaultValues: { variants: [{ sku: "MUG-1" }] },
      errors: {
        variants: {
          type: "minLength",
          root: { type: "minLength", message: "At least two options are required." },
        },
      },
    });
    return (
      <ArrayFieldEditor
        field={{
          type: "array",
          name: "variants",
          label: "Product options",
          fields: [{ type: "text", name: "sku" }],
          admin: { description: "Stock for each SKU." },
        }}
        control={control}
        name="variants"
        renderField={({ namePrefix }) => <span>{namePrefix}</span>}
      />
    );
  }
  const html = renderToStaticMarkup(<ProductOptions />);
  expect(html).toContain("<legend");
  expect(html).toContain("Product options");
  expect(html).toMatch(
    /aria-describedby="([^"]+) ([^"]+)"[\s\S]*id="\1"[^>]*>Stock for each SKU\.[\s\S]*id="\2"[^>]*>At least two options are required/,
  );
  expect(html).toContain("variants.0");
  expect(html).toContain("Add item");
});
