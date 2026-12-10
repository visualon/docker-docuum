variable "OWNER" {
  default = "visualon"
}

variable "FILE" {
  default = "docker-cleanup"
}

// commit sha, makes the test images of concurrent builds unique
variable "SHA" {
  default = "local"
}

group "default" {
  targets = ["build"]
}

// builds all images on linux and pushes them to the cache repository for testing
target "build" {
  name   = "build-${tgt}"
  matrix = {
    tgt = ["linux", "windows-2022", "windows-2025"]
  }
  context    = "."
  target     = tgt
  platforms  = [tgt == "linux" ? "linux/amd64" : "windows/amd64"]
  tags       = ["ghcr.io/${OWNER}/cache:${FILE}-${tgt}-${SHA}", "ghcr.io/${OWNER}/cache:${FILE}-${tgt}"]
  cache-from = ["type=registry,ref=ghcr.io/${OWNER}/cache:${FILE}-${tgt}"]
  cache-to   = ["type=inline"]
  output     = ["type=registry"]
}
