import type { PontxJsonSchema } from "@pontx/spec";

interface ParamsTableProps {
  params: Array<{
    name: string;
    value?: string;
    type?: string;
    required?: boolean;
    description?: string;
    schema?: PontxJsonSchema;
  }>;
}

function schemaTypeLabel(schema?: PontxJsonSchema): string {
  if (!schema) return "";
  if (schema.$ref) return schema.$ref.split("/").pop() || "";
  if (schema.type === "array" && schema.items) {
    return `${schemaTypeLabel(schema.items)}[]`;
  }
  return schema.type || "";
}

export function ParamsTable({ params }: ParamsTableProps) {
  if (params.length === 0) {
    return (
      <div className="text-[var(--text-secondary)] text-xs py-4 text-center">
        No parameters
      </div>
    );
  }

  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-[var(--text-secondary)] border-b border-[var(--border-color)]">
          <th className="px-2 py-1 font-medium">Name</th>
          <th className="px-2 py-1 font-medium">Value</th>
          <th className="px-2 py-1 font-medium">Type</th>
          <th className="px-2 py-1 font-medium">Required</th>
          <th className="px-2 py-1 font-medium">Description</th>
        </tr>
      </thead>
      <tbody>
        {params.map((p) => (
          <tr
            key={p.name}
            className="border-b border-[var(--border-color)] hover:bg-[var(--row-hover)]"
          >
            <td className="px-2 py-1 font-medium">{p.name}</td>
            <td className="px-2 py-1 text-green-700 max-w-[200px] truncate">
              {p.value ?? "-"}
            </td>
            <td className="px-2 py-1 text-[var(--text-secondary)]">
              {p.type || schemaTypeLabel(p.schema)}
            </td>
            <td className="px-2 py-1">
              {p.required ? (
                <span className="text-red-500">yes</span>
              ) : (
                <span className="text-[var(--text-secondary)]">no</span>
              )}
            </td>
            <td className="px-2 py-1 text-[var(--text-secondary)] max-w-[200px] truncate">
              {p.description || "-"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
