terraform {
  required_version = ">= 1.11.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.7"
    }
  }

  backend "gcs" {
    bucket = "tfstate-bucket-prueba-tecnica-goes"
    prefix = "env/dev"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}
