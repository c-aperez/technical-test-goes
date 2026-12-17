# Prueba Técnica Goes

## Qué es

Una API mínima en JSON con dos endpoints:

- **`GET /health`**: indica que el servicio está vivo. Responde `{"status":"ok"}`.
- **`GET /tramites/{id}`**: devuelve el estado de un trámite, por ejemplo
  `{"id":"TRM-0002","estado":"en_revision","actualizado":"2026-12-12T09:15:00Z"}`.
  Si el trámite no existe, responde 404.

Los trámites son un conjunto fijo en memoria (`TRM-0001` a `TRM-0004`). No hay
base de datos, autenticación ni dependencias externas.

Al arrancar, el API lee la variable de entorno API_KEY, que en Cloud Run viene de Secret Manager. Si
no está definida, el API no arranca y Cloud Run sigue atendiendo con la revisión anterior.

## Para qué se hace

Para la Prueba Técnica Goes, donde lo que se evalúa es la plataforma y no la
aplicación. Por eso la API es lo más simple posible: su trabajo es darle a la
plataforma algo real que construir, probar, desplegar en Google Cloud y vigilar
mediante "/health".

## Tecnologías

| Capa | Tecnología |
|---|---|
| Runtime | Node.js 24 LTS, con el servidor HTTP nativo (`node:http`) |
| Lenguaje | TypeScript, ejecutado directamente por Node, sin paso de compilación |
| Dependencias | Ninguna en producción; `typescript` solo para la verificación de tipos |
| Pruebas | Test runner nativo de Node (`node --test`) |
| Contenedor | Docker multi-etapa sobre `node:24-slim` fijado por digest: una etapa corre el typecheck y las pruebas, la final solo lleva el código y corre como usuario no-root |
| Nube | Google Cloud Platform: Cloud Run, Artifact Registry y Secret Manager |
| Infraestructura | Terraform ≥ 1.11, con el state remoto en un bucket de GCS |
| CI/CD | GitHub Actions, autenticado con Workload Identity Federation (sin llaves JSON) |

## Arquitectura

```mermaid
flowchart LR
    dev["Desarrollador"] -->|"PR desde feature/*"| gh["GitHub<br/>main protegida"]
    gh -->|"en cada PR"| ci["ci.yml<br/>tests dentro del docker build,<br/>terraform fmt y validate"]
    gh -->|"merge a main"| deploy["deploy.yml<br/>build, push, deploy y /health"]
    gh -->|"programado"| drift["drift.yml<br/>terraform plan"]

    subgraph gcp["GCP: pruebatecnica-goes"]
        ar[("Artifact Registry<br/>tag = SHA del commit, inmutable")]
        run["Cloud Run<br/>tramites-api"]
        sm[("Secret Manager<br/>API_KEY")]
        state[("GCS<br/>tfstate")]
    end

    deploy -->|"WIF: sa-tramites-api-cicd"| ar
    deploy -->|"WIF: sa-tramites-api-cicd"| run
    ar --> run
    sm -->|"variable API_KEY"| run
    drift -->|"WIF: sa-tramites-api-drift<br/>solo lectura"| state
    user["Ciudadano"] -->|"HTTPS"| run
```

Terraform administra Artifact Registry, Cloud Run, Secret Manager, las cuentas
de servicio y Workload Identity Federation. Cada pieza usa su propia cuenta de
servicio:

- **"sa-tramites-api-run"**: con ella corre Cloud Run, y solo puede leer el secreto.
- **"sa-tramites-api-cicd"**: la usa el pipeline. Solo escribe en el repositorio de
  imágenes y despliega este servicio.
- **"sa-tramites-api-drift"**: la usa el chequeo de drift y es de solo lectura.

## Cómo desplegar desde cero

**Prerequisitos:** Es necesario tener instalado gcloud-cli, terraform > 1.11 y
Docker.

1. **Credenciales locales**
   ```bash
   gcloud auth login
   gcloud auth application-default login
   gcloud config set project pruebatecnica-goes
   ```
2. **Creación del bucket del state**: una sola vez, con state local:
   ```bash
   cd terraform/bootstrap
   terraform init && terraform apply
   ```
3. **APIs y Artifact Registry**:
   ```bash
   cd ..
   terraform init
   terraform apply -target=google_artifact_registry_repository.docker_repo
   ```
4. **Imagen inicial**:
   ```bash
   gcloud auth configure-docker us-central1-docker.pkg.dev
   docker build --platform linux/amd64 -t us-central1-docker.pkg.dev/pruebatecnica-goes/tramites-api/tramites-api:0.1.0 .
   docker push us-central1-docker.pkg.dev/pruebatecnica-goes/tramites-api/tramites-api:0.1.0
   ```
5. **Resto de recursos**:
   ```bash
   terraform apply
   terraform output
   ```
6. **GitHub:**
   - Environment "production", limitado a la rama "main" y con revisores
     obligatorios. Lleva estas variables, que salen de "terraform output":
     "GCP_PROJECT_ID", "GCP_REGION", "AR_REPO", "WIF_PROVIDER", "DEPLOYER_SA" y
     "DRIFT_SA".
   - Ruleset sobre "main": PR obligatorio y los checks "Build and test" y
     "Terraform" en verde.
7. **Alerta de presupuesto**: USD 10 al mes.

A partir de ahí, cada merge a "main" construye la imagen, la etiqueta con el SHA
del commit, la publica y la despliega.

**Correr local:**

```bash
npm ci
cp .env.example .env
npm test && npm start   # http://localhost:8080/health
```

**Destruir:**:

```bash
cd terraform && terraform destroy
cd bootstrap && terraform destroy
```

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
    - **Atributo "secret_data":** Lo descarté porque el valor del secreto queda expuesto dentro del tfstate. Marcarlo como 'sensitive' solo oculta la salida en consola; cualquier identidad con permisos de lectura sobre el bucket podría leerla.
    - **Crear la versión manualmente:** Lo descarto porque introduce un paso manual fuera de IaC. La revisión inicial de Cloud Run fallaría hasta que alguien cargara el valor manualmente.

- **Decisión 4**: Autenticación del pipeline con Workload Identity Federation

  - **Contexto**: GitHub Actions necesita credenciales de GCP para publicar imágenes en Artifact Registry y desplegar en Cloud Run.

  - **Decisión**: El pipeline se autentica con el token OIDC que GitHub emite en cada ejecución y lo intercambia por credenciales de corta duración de la cuenta de servicio. El proveedor de identidad solo acepta tokens del repositorio y de la rama "main": un workflow de un PR o de otra rama no obtiene credenciales.

  - **Alternativas descartadas**
    - **Llave JSON en los secretos de GitHub:** La descarté porque es una credencial de larga duración que hay que rotar a mano y que, si se filtra en un commit o en un log, da acceso con los permisos de esa cuenta hasta que alguien la revoque.


## Pendientes

Lo que haría a continuación, en orden de prioridad:

1. **Pasar la alerta de presupuesto a Terraform** (`google_billing_budget`). Hoy
   está creada en la consola, así que `terraform destroy` no la elimina.
2. **Terraform en el pipeline:** un `plan` comentado en cada PR que toque
   `terraform/` y el `apply` con aprobación en el environment. Hoy lo aplico
   desde mi máquina, para que el pipeline no necesite permisos para crear
   cuentas de servicio ni cambiar IAM.
3. **Aviso del drift:** hoy el aviso es el correo de GitHub cuando falla el job.
   Abriría un issue automático con el plan, o mandaría un mensaje al canal del
   equipo.
4. **Monitoreo:** un uptime check sobre `/health` y alertas por tasa de errores
   y latencia. Hoy solo están los logs y métricas que Cloud Run trae por defecto.
5. **Despliegue gradual:** publicar la revisión sin tráfico (`--no-traffic`),
   probarla y luego moverle el tráfico. Hoy cada deploy recibe el 100 % del
   tráfico de inmediato y el rollback es manual con
   `gcloud run services update-traffic`.
6. **Capacidad:** el máximo de 2 instancias y el escalado a cero responden al
   presupuesto de la prueba. Para el tráfico nacional en horario laboral subiría
   el máximo y dejaría instancias mínimas durante ese horario.
7. **Cadena de suministro:** fijar las acciones de GitHub por SHA en lugar de
   por tag y pasar `GIT_SHA` al build, que hoy deja vacía la etiqueta
   `org.opencontainers.image.revision`.
8. **Ambientes:** hoy existe uno solo. Separaría desarrollo y producción en
   proyectos distintos y reutilizaría los mismos módulos.

## Uso de IA

Usé Claude Code (Claude Opus 5.5) como asistente. Los commits en los que
escribió código conservan la línea `Co-Authored-By`.

- **Código de la API, tests e ignores:** los escribió el asistente y
  yo los revisé.
- **Terraform y workflows:** los escribí yo. El asistente los revisó y aplicó
  cambios puntuales que le pedí, como los permisos a nivel de recurso, los tags
  inmutables y la limpieza de Artifact Registry, y la condición de WIF por rama
  "main".
- **`CRITERIO.md`:** lo escribí yo.
- **Este README:** las decisiones son mías. El diagrama, la guía de despliegue y
  la lista de pendientes los redactó el asistente y yo los revisé.

Las operaciones de Git las hice yo.