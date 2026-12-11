PRETTIER_LOG_LEVEL?=warn
PRETTIER_VERSION:=$(shell jq -r '.devDependencies.prettier' package.json)

.PHONY: check
check:
	skargo check

.PHONY: build
build:
	skargo build

.PHONY: build-release
build-release:
	skargo build --release --bin skjs

JUNITXML_FLAGS=$(if $(JUNITXML),--junitxml $(JUNITXML))
# Passed straight to the prebuilt test binary on a build-cache hit (skargo
# test would forward it to the binary as --junitxml=...).
JUNITXML_FLAGS_BIN=$(if $(JUNITXML),--junitxml=$(JUNITXML))

SKJS_DEV_TEST=target/host/dev/test
SKJS_JOBS?=$(shell bin/effective_nproc.sh)
# Extra flags forwarded to `skargo test` (e.g. `--one-shot` in CI to skip
# building persistent `state.db` files that ephemeral runners discard).
SKARGO_TEST_FLAGS?=

# SKJS_PREBUILT=1 is set by CI when the dev binaries were restored from the
# build cache (see bin/ci_build_cache.sh); skip the skargo build and run the
# prebuilt test binary directly.
.PHONY: test
test:
ifeq ($(SKJS_PREBUILT),1)
	SKARGO_BIN=test $(SKJS_DEV_TEST) $(JUNITXML_FLAGS_BIN) -j$(SKJS_JOBS)
else
	skargo test $(SKARGO_TEST_FLAGS) -j$(SKJS_JOBS) $(JUNITXML_FLAGS)
endif
	parallel --halt now,fail=1 ::: \
		./tests/test_incremental.sh \
		./tests/test_incremental_perf.sh \
		./tests/test_affected_files.sh \
		./tests/test_stdin.sh \
		./tests/test_config_change.sh

# Run the incremental performance regression test against the release binary
# (builds target/host/release/skjs if missing).
.PHONY: test-perf
test-perf: build-release
	SKJS=./target/host/release/skjs ./tests/test_incremental_perf.sh

# Run only the CFG expectation tests (UPDATE_EXPECT=1 to regenerate expectations)
.PHONY: test-cfg
test-cfg:
	skargo test testCFG

# Run only the dead-code expectation tests (UPDATE_EXPECT=1 to regenerate)
.PHONY: test-deadcode
test-deadcode:
	skargo test testDeadCode

.PHONY: fmt-sk
fmt-sk: # Keep in sync with bin/git_hooks/check_format.sh
	find . -name \*.sk | parallel skfmt -i {}

.PHONY: fmt-js
fmt-js: # Keep in sync with bin/git_hooks/check_format.sh
	npx -y prettier@$(PRETTIER_VERSION) --log-level $(PRETTIER_LOG_LEVEL) --write .

.PHONY: fmt
fmt: fmt-sk fmt-js # Keep in sync with bin/git_hooks/check_format.sh

.PHONY: check-fmt
check-fmt:
	PRETTIER_LOG_LEVEL=debug ${MAKE} fmt
	if ! git diff --quiet --exit-code --ignore-submodules; then echo "make fmt changed some files:"; git diff --name-only; exit 1; fi

.PHONY: check-sh
check-sh:
	git ls-files "*.sh" | xargs shellcheck
	bin/merge-bot.sh --selftest
	bin/ci_classify_changes.sh --selftest
	.buildkite/test_generate_pipeline.sh
	bin/effective_nproc.sh --selftest
	devtools/tscert.sh --selftest
	node devtools/run-tscert.mjs --selftest
	scripts/check-generated-examples.sh --selftest

# Docker targets: run skargo commands inside the Skip Docker image.
# Override DOCKER_IMAGE or SKIP_DIR if needed:
#   make test-in-docker SKIP_DIR=/path/to/skip
#   make test-in-docker DOCKER_IMAGE=skiplabs/skip:0.1.0
# When running inside a devcontainer, commands run directly (no docker).
DOCKER_IMAGE?=skiplabs/skip:latest
SKIP_DIR?=$(CURDIR)/../skip

DOCKER_ENV_FLAGS= \
	$(if $(UPDATE_EXPECT),-e UPDATE_EXPECT=$(UPDATE_EXPECT)) \
	$(if $(SKJS),-e SKJS=$(SKJS)) \
	$(if $(SKJS_PERF_BUDGET_MS),-e SKJS_PERF_BUDGET_MS=$(SKJS_PERF_BUDGET_MS)) \
	$(if $(SKJS_PERF_MODULES),-e SKJS_PERF_MODULES=$(SKJS_PERF_MODULES))

ifdef DEVCONTAINER
  DOCKER_RUN =
else
  DOCKER_RUN = docker run --rm $(DOCKER_ENV_FLAGS) -v "$(CURDIR):/work/skjs" -v "$(SKIP_DIR):/work/skip" -w /work/skjs $(DOCKER_IMAGE)
endif

.PHONY: test-in-docker
test-in-docker:
	$(DOCKER_RUN) make test

.PHONY: test-perf-in-docker
test-perf-in-docker:
	$(DOCKER_RUN) make test-perf

.PHONY: build-release-in-docker
build-release-in-docker:
	$(DOCKER_RUN) make build-release

.PHONY: test-cfg-in-docker
test-cfg-in-docker:
	$(DOCKER_RUN) make test-cfg

.PHONY: test-deadcode-in-docker
test-deadcode-in-docker:
	$(DOCKER_RUN) make test-deadcode

%-in-docker:
	$(DOCKER_RUN) skargo $*

.PHONY: check-file-in-docker
check-file-in-docker:
	: $${FILE:?Usage: make check-file-in-docker FILE=path/to/file.ts [BIN=target/host/dev/skjs]}
	$(DOCKER_RUN) $(if $(BIN),$(BIN),skargo run --) check --import-stubs import-stubs "$(FILE)"

# Run TScert (advisory, model-based soundness guideline; see docs/tscert.md) on one file.
.PHONY: tscert-file
tscert-file:
	: $${FILE:?Usage: make tscert-file FILE=path/to/file.ts [TSCERT_ARGS="..."]}
	devtools/tscert.sh "$(FILE)" $(TSCERT_ARGS)

# Run the advisory TScert differential audit over examples/src (or TARGETS=...).
.PHONY: tscert-examples
tscert-examples:
	node devtools/run-tscert.mjs $(if $(TARGETS),$(TARGETS),examples/src)

.PHONY: clean
clean:
	skargo clean

# install the repo pre-commit hook locally
.git/hooks/pre-commit: bin/git_hooks/check_format.sh
	ln -s $(PWD)/bin/git_hooks/check_format.sh .git/hooks/pre-commit

.PHONY: setup-git-hooks
setup-git-hooks: .git/hooks/pre-commit
