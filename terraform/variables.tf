variable "state_bucket_name" {
  description = "Bucket del estado remoto"
  type        = string
  default     = "tfstate-bucket-prueba-tecnica-goes"
}

variable "project_id" {
  description = "ID del proyecto de GCP"
  type        = string
  default     = "pruebatecnica-goes"
}

variable "region" {
  description = "Región principal de despliegue"
  type        = string
  default     = "us-central1"
}

variable "service_name" {
  description = "Nombre del servicio en Cloud Run y Artifact Registry"
  type        = string
  default     = "tramites-api"
}

variable "image_tag" {
  description = "Tag inmutable de la imagen Docker"
  type        = string
  default     = "0.1.0"
}

variable "github_repo" {
  description = "Repositorio de GitHub"
  type        = string
  default     = "c-aperez/technical-test-goes"
}
