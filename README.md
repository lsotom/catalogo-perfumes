# 🌺 PARFUM — Catálogo de Perfumes

MVP de catálogo de perfumes con panel de administración CRUD completo.

## Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar el servidor
npm start
# o también:
node server.js
```

El servidor arrancará en **http://localhost:3000**

## Páginas

| URL | Descripción |
|-----|-------------|
| `http://localhost:3000` | 🌺 Catálogo público |
| `http://localhost:3000/admin` | 🔐 Panel de administración |

## Funcionalidades

### Catálogo Público
- Visualización de todos los perfumes en grid elegante
- **Búsqueda** en tiempo real por nombre, descripción y notas
- **Ordenación** por nombre, precio ascendente/descendente
- **Modal de detalle** con imagen, precio, stock y pirámide olfativa
- Indicadores de stock (disponible / stock bajo / agotado)

### Panel de Administración (CRUD)
- **Crear** nuevos perfumes con imagen, nombre, precio, stock, descripción y notas
- **Editar** cualquier producto existente
- **Eliminar** con confirmación
- **Estadísticas** en tiempo real (total, precio promedio, stock bajo, agotados)
- Subida de imágenes con arrastrar y soltar
- Búsqueda de productos en la tabla

## Stack Tecnológico

- **Backend**: Node.js + Express
- **Almacenamiento**: JSON (data/perfumes.json) + sistema de archivos para imágenes
- **Subida de archivos**: Multer
- **Frontend**: HTML5 + CSS3 + JavaScript vanilla
- **Tipografía**: Cormorant Garamond + Jost (Google Fonts)

## Estructura del Proyecto

```
perfume-catalog/
├── server.js           # Servidor Express + API REST
├── data/
│   └── perfumes.json   # Base de datos JSON
└── public/
    ├── index.html      # Catálogo público
    ├── admin.html      # Panel admin
    ├── css/
    │   ├── catalog.css
    │   └── admin.css
    ├── js/
    │   ├── catalog.js
    │   └── admin.js
    ├── images/
    │   └── default-perfume.jpg
    └── uploads/        # Imágenes subidas (auto-generado)
```

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/perfumes` | Listar perfumes (acepta `?search=&sort=`) |
| GET | `/api/perfumes/:id` | Obtener un perfume |
| POST | `/api/perfumes` | Crear perfume (multipart/form-data) |
| PUT | `/api/perfumes/:id` | Actualizar perfume |
| DELETE | `/api/perfumes/:id` | Eliminar perfume |

## Campos del Producto

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `name` | string | Nombre del perfume (requerido) |
| `price` | number | Precio en USD (requerido) |
| `stock` | number | Unidades en inventario |
| `description` | string | Descripción del producto |
| `notes` | string | Pirámide olfativa / nota abierta |
| `image` | file | Imagen del producto (JPG/PNG/WebP, máx. 5MB) |
