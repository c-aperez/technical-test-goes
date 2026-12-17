variable "project_id" {
  description = "ID del proyecto de GCP"
  type        = string
  default     = "pruebatecnica-goes"
}

variable "region" {
  description = "Región del bucket"
  type        = string
  default     = "us-central1"
}

variable "state_bucket_name" {
  description = "Nombre para el bucket de Terraform"
  type        = string
  default     = "tfstate-bucket-prueba-tecnica-goes"
}
