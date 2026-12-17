output "cloud_run_url" {
  description = "URL pública del servicio desplegado"
  value       = google_cloud_run_v2_service.app.uri
}

output "artifact_registry_repo" {
  description = "Ruta completa del repositorio en Artifact Registry"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.docker_repo.repository_id}"
}

output "cicd_service_account_email" {
  description = "Email de la Service Account para GitHub Actions"
  value       = google_service_account.cicd_deployer.email
}

output "workload_identity_provider" {
  description = "Resource name del Workload Identity Provider para GitHub Actions"
  value       = google_iam_workload_identity_pool_provider.github_provider.name
}

output "drift_service_account_email" {
  description = "Email para detección de drift"
  value       = google_service_account.drift_checker.email
}
