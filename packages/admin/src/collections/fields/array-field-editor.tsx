import { Plus, Trash2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import type { NpArrayField, NpFieldConfig } from "@nexpress/core";
import type { Control } from "react-hook-form";
import { useFieldArray, useFormState } from "react-hook-form";

import { Button } from "../../ui/button.js";

interface RenderFieldArgs {
  field: NpFieldConfig;
  control: Control<Record<string, unknown>>;
  namePrefix: string;
}

interface ArrayFieldEditorProps {
  field: NpArrayField;
  control: Control<Record<string, unknown>>;
  name: string;
  renderField: (args: RenderFieldArgs) => ReactNode;
}

const createEmptyRow = (fields: NpFieldConfig[]): Record<string, unknown> => {
  const row: Record<string, unknown> = {};

  for (const field of fields) {
    if (field.type === "row" || field.type === "collapsible") {
      Object.assign(row, createEmptyRow(field.fields));
      continue;
    }

    if (field.type === "group") {
      row[field.name] = createEmptyRow(field.fields);
      continue;
    }

    if (field.defaultValue !== undefined) {
      row[field.name] = field.defaultValue;
      continue;
    }

    if (field.type === "array") {
      row[field.name] = [];
      continue;
    }

    if (field.type === "checkbox") {
      row[field.name] = false;
      continue;
    }

    row[field.name] = "";
  }

  return row;
};

export function ArrayFieldEditor({ field, control, name, renderField }: ArrayFieldEditorProps) {
  const { fields, append, remove } = useFieldArray({
    control: control as never,
    name: name as never,
  });
  const canAdd = field.maxRows === undefined || fields.length < field.maxRows;

  const id = useId();
  const formState = useFormState({ control, name, exact: true });
  const { error } = control.getFieldState(name, formState);
  const message = error?.root?.message ?? error?.message;
  const description = field.admin?.description;
  const describedBy = [description && id + "-description", message && id + "-error"]
    .filter(Boolean)
    .join(" ");

  return (
    <fieldset
      className="min-w-0 space-y-2"
      aria-describedby={describedBy || undefined}
      aria-invalid={message ? true : undefined}
    >
      <legend className="max-w-full break-words text-sm font-medium">
        {field.label ?? field.name}
      </legend>
      {description ? (
        <p id={id + "-description"} className="break-words text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}

      <div className="min-w-0 space-y-4">
        {fields.map((item, index) => {
          const rowPrefix = `${name}.${index}`;
          const canRemove = field.minRows === undefined || fields.length > field.minRows;
          const rowKey =
            typeof item === "object" && item !== null && "id" in item
              ? String(item.id)
              : `${name}-${index}`;

          return (
            <div
              key={rowKey}
              className="min-w-0 space-y-4 rounded-xl border border-border/60 p-3 sm:p-4"
            >
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 break-words text-sm font-medium text-foreground">
                  Item {index + 1}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => remove(index)}
                  disabled={!canRemove}
                >
                  <Trash2 className="size-3.5" />
                  Remove
                </Button>
              </div>

              <div className="min-w-0 space-y-4">
                {field.fields.map((nestedField, nestedIndex) => (
                  <div
                    key={
                      nestedField.type === "row" || nestedField.type === "collapsible"
                        ? `${nestedField.type}-${nestedIndex}`
                        : nestedField.name
                    }
                    className="min-w-0"
                  >
                    {renderField({
                      field: nestedField,
                      control,
                      namePrefix: rowPrefix,
                    })}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        <Button
          type="button"
          variant="outline"
          onClick={() => append(createEmptyRow(field.fields))}
          disabled={!canAdd}
          className="w-full sm:w-auto"
        >
          <Plus className="size-3.5" />
          Add item
        </Button>
      </div>

      {message ? (
        <p id={id + "-error"} className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </fieldset>
  );
}
