resource "google_secret_manager_secret" "api_key" {
  secret_id = "${var.service_name}-api-key"

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

ephemeral "random_password" "api_key_gen" {
  length  = 32
  special = false
}

resource "google_secret_manager_secret_version" "api_key_v1" {
  secret                 = google_secret_manager_secret.api_key.id
  secret_data_wo         = ephemeral.random_password.api_key_gen.result
  secret_data_wo_version = 1
}
