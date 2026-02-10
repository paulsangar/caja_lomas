---
name: Diagnostico API
description: Procedimientos para validar y corregir errores en los endpoints de PHP y su conexión con el Frontend.
---

# Procedimientos de Diagnóstico

## 1. Verificación de Endpoints
Cuando un componente de React no cargue datos o se quede en "Cargando...":
1. Identificar el endpoint en el `fetch` (ej. `./api/socios/list.php`).
2. Abrir el archivo PHP y verificar que incluya `db.php` correctamente.
3. Comprobar que el JSON de respuesta sea válido:
   - No debe haber errores de PHP ni advertencias (Warnings) que rompan el formato JSON.
   - Siempre debe retornar un objeto con `{ success: true/false, data: [] }`.

## 2. Logs de Error
- Revisar `api/socios/error_log.txt` para errores SQL.
- Usar el script de diagnóstico `api/test/check_socios.php` para validar la integridad de la base de datos.

## 3. Reglas de SQL
- Siempre usar `LEFT JOIN` cuando se vinculen tablas que puedan tener registros faltantes (ej. Registro público que aún no es Socio).
- Validar que los nombres de las columnas coincidan con el esquema real (usar `check_socios.php` para ver nombres de columnas).
