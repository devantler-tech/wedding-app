#!/bin/sh
set -eu

repo_root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

fail() {
	printf 'FAIL: %s\n' "$*" >&2
	exit 1
}

kubectl kustomize "$repo_root/deploy" > "$work/root.yaml" || fail "deploy/ does not render"
kubectl kustomize "$repo_root/deploy/prod" > "$work/prod.yaml" || fail "deploy/prod does not render"

# The platform reconciles deploy/ for production, so it must be exactly deploy/prod.
cmp -s "$work/root.yaml" "$work/prod.yaml" ||
	fail "deploy/kustomization.yaml must include only ./prod"

storage_class=$(yq eval-all 'select(.kind == "Cluster" and .metadata.name == "wedding-db") | .spec.storage.storageClass' "$work/prod.yaml")
[ "$storage_class" = longhorn-v2 ] || fail "deploy/prod must provision wedding-db on Longhorn V2"

prod_instances=$(yq eval-all 'select(.kind == "Cluster" and .metadata.name == "wedding-db") | .spec.instances' "$work/prod.yaml")
[ "$prod_instances" = 3 ] || fail "deploy/prod must run three database instances"
prod_image=$(yq eval-all 'select(.kind == "Cluster" and .metadata.name == "wedding-db") | .spec.imageName' "$work/prod.yaml")
case "$prod_image" in
ghcr.io/cloudnative-pg/postgresql:18.*) ;;
*) fail "deploy/prod must name its PostgreSQL 18 image, found $prod_image" ;;
esac
# A new database accepts only its owner. Coroot logs in as the app's login and starts at `postgres`.
yq eval-all 'select(.kind == "Cluster" and .metadata.name == "wedding-db") | .spec.bootstrap.initdb.postInitSQL[]' "$work/prod.yaml" |
	grep -qx 'GRANT CONNECT ON DATABASE postgres TO pg_monitor' ||
	fail "deploy/prod must let monitoring connect to a new wedding database"
prod_resize=$(yq eval-all 'select(.kind == "Cluster" and .metadata.name == "wedding-db") | .spec.storage.resizeInUseVolumes' "$work/prod.yaml")
[ "$prod_resize" != false ] || fail "deploy/prod must let CloudNativePG resize its database claims"

prod_memory=$(yq eval-all 'select(.kind == "Cluster" and .metadata.name == "wedding-db") | .spec.resources.requests.memory + "/" + .spec.resources.limits.memory' "$work/prod.yaml")
[ "$prod_memory" = 256Mi/512Mi ] || fail "deploy/prod must give each database instance a 256Mi memory request and a 512Mi limit"
