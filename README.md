# Prueba Técnica Goes

## Qué es

Una API mínima en JSON con dos endpoints:

- **`GET /health`**: indica que el servicio está vivo. Responde `{"status":"ok"}`.
- **`GET /tramites/{id}`**: devuelve el estado de un trámite, por ejemplo
  `{"id":"TRM-0002","estado":"en_revision","actualizado":"2026-12-12T09:15:00Z"}`.
  Si el trámite no existe, responde 404.

Los trámites son un conjunto fijo en memoria (`TRM-0001` a `TRM-0004`). No hay
base de datos, autenticación ni dependencias externas.

## Para qué se hace

Para la Prueba Técnica Goes, donde lo que se evalúa es la plataforma y no la
aplicación. Por eso la API es lo más simple posible: su trabajo es darle a la
plataforma algo real que construir, probar, desplegar en Google Cloud y vigilar
mediante `/health`.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Runtime | Node.js 24 LTS, con el servidor HTTP nativo (`node:http`) |
| Lenguaje | TypeScript, ejecutado directamente por Node, sin paso de compilación |
| Dependencias | Ninguna en producción; `typescript` solo para la verificación de tipos |
| Pruebas | Test runner nativo de Node (`node --test`) |
| Contenedor | Docker multi-etapa sobre `node:24-slim` fijado por digest: una etapa corre el typecheck y las pruebas, la final solo lleva el código y corre como usuario no-root |
| Nube | Google Cloud Platform: Cloud Run |


## Decisiones Técnicas

- **Decisión 1**: State local

  - **Contexto**: La plataforma utiliza dos archivos de estado separados. El stack principal emplea un backend remoto en GCS, compartido, con versionado activo y acceso público restringido. Por su parte, el bootstrap opera con un estado local excluido en el .gitignore por motivos de seguridad.

  - **Decisión**: El bucket no puede almacenar el estado de la misma configuración de Terraform que lo crea antes de existir. Dado que bootstrap se ejecuta una única vez al inicio y rara vez cambia, mantener su estado local no es un problema. En caso de recrear el estado en local, utilizaré un terraform import.

  - **Alternativas descartadas**
    - **Crear el bucket a mano desde la consola o terminal:** Fue mi primer enfoque y lo descarté porque no es reproducible, no deja registro de su configuración y no se elimina con el destroy de terraform, como exige la prueba.

  - **En otros casos**: Yo manejo los buckets de estado en un proyecto central de administración, separado de los proyectos de cada servicio.

- **Decisión 2**: Arranque inicial mediante despliegue por etapas con "-target" frente a imagen pública temporal

  - **Contexto**: Cloud Run valida y descarga la imagen del contenedor al momento de crear el servicio, pero Artifact Registry se aprovisiona en el mismo stack, provocando una dependencia circular en el primer despliegue.

  - **Decisión**: He optado por un aprovisionamiento inicial en dos fases utilizando -target para crear primero las APIs, IAM, Secret Manager y Artifact Registry, publicar la imagen inicial versionada y posteriormente ejecutar terraform apply completo para levantar Cloud Run.

  - **Alternativas descartadas**
    - **Usar una imagen pública temporal:** La descarto porque introduce una imagen que no construimos ni controlamos, lo cual contradice el estándar de imágenes versionadas e inmutables. 
    - **Gestionar Cloud Run fuera de Terraform:** La descarto porque el requerimiento solicita Cloud Run bajo Terraform y porque sacaría del código la cuenta de servicio, la inyección de secretos y las reglas de escalado, perdiendo visibilidad y detección de drift ante cambios manuales en consola.
  
- **Decisión 3**: Gestión del valor del secreto fuera del terraform.tfstate

  - **Contexto**: Cloud Run referencia la versión latest de Secret Manager, pero almacenar el valor de secret_data directamente en Terraform expone el secreto dentro del archivo de estado remoto.

  - **Decisión**: He optado por utilizar el atributo de solo escritura secret_data_wo junto con un recurso ephemeral, logrando un aprovisionamiento automatizado sin persistir el valor en el estado.

  - **Alternativas descartadas**
    - **Atributo `secret_data`:** Lo descarté porque el valor del secreto queda expuesto dentro del tfstate. Marcarlo como 'sensitive' solo oculta la salida en consola; cualquier identidad con permisos de lectura sobre el bucket podría leerla.
    - **Crear la versión manualmente:** Lo descarto porque introduce un paso manual fuera de IaC. La revisión inicial de Cloud Run fallaría hasta que alguien cargara el valor manualmente.

- **Decisión 4**: Autenticación del pipeline con Workload Identity Federation

  - **Contexto**: GitHub Actions necesita credenciales de GCP para publicar imágenes en Artifact Registry y desplegar en Cloud Run.

  - **Decisión**: El pipeline se autentica con el token OIDC que GitHub emite en cada ejecución y lo intercambia por credenciales de corta duración de la cuenta de servicio. El proveedor de identidad solo acepta tokens del repositorio y de la rama `main`: un workflow de un PR o de otra rama no obtiene credenciales.

  - **Alternativas descartadas**
    - **Llave JSON en los secretos de GitHub:** La descarté porque es una credencial de larga duración que hay que rotar a mano y que, si se filtra en un commit o en un log, da acceso con los permisos de esa cuenta hasta que alguien la revoque.