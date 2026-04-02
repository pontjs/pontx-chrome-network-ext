# PontxSpec 类型参考

## PontxSpec (spec.d.ts)

```ts
class PontxSpec {
  name: string;
  info?: OAS3.InfoObject;
  apis: Record<string, PontxAPI>;        // 键格式: "tagName/apiName"
  tags?: OAS3.TagObject[];
  servers?: OAS3.ServerObject[];         // servers[0].url 可提取 basePath
  components?: PontxComponents;
  style?: "RPC" | "RESTFul" | "GraphQL";
}
```

## PontxAPI (api.d.ts)

```ts
class PontxAPI {
  name?: string;
  path: string;                          // 例: "/api/v1/pets/{id}"
  method: "GET" | "POST" | "PUT" | "DELETE" | "OPTIONS" | "HEAD" | "PATCH" | "TRACE";
  title?: string;
  summary?: string;
  description?: string;
  parameters?: Parameter[];
  responses: {
    default?: ResponseObject;
    [statusCode: string]: ResponseObject;
  };
  deprecated?: boolean;
}
```

## Parameter (api.d.ts)

```ts
class Parameter {
  schema: PontxJsonSchema;
  name: string;
  required: boolean;
  in: "query" | "body" | "path" | "formData" | "header";
}
```

## ResponseObject (api.d.ts)

```ts
type ResponseObject = {
  schema?: PontxJsonSchema;
  headers?: { [key: string]: HeaderObject };
  description?: string;
};
```

## PontxJsonSchema (schema.d.ts)

```ts
interface PontxJsonSchema {
  type: SimpleTypes;                     // "array"|"boolean"|"integer"|"number"|"object"|"string"|"generic"
  $ref?: string;
  title?: string;
  description?: string;
  required?: string[];
  items?: PontxJsonSchema;              // 数组元素 schema
  properties?: PontxJsonSchemaMap;      // 对象属性
  additionalProperties?: PontxJsonSchema;
  enum?: any[];
  enumValueTitles?: Record<string, string>;
  genericRef?: GenericRef;
  default?: any;
  format?: string;
}
```

## PontxComponents (spec.d.ts)

```ts
type PontxComponents = {
  schemas: Record<string, PontxJsonSchema>;
};
```

## 关键结构说明

- `PontxSpec.apis` 的键格式为 `"tagName/apiName"`，例如 `"pet/addPet"`
- `PontxAPI.path` 中路径参数用 `{paramName}` 表示
- `PontxAPI.method` 为大写 HTTP 方法
- `Parameter.in` 表示参数位置：query/body/path/formData/header
- `PontxSpec.servers[0].url` 可用于提取 API 的 basePath 前缀
