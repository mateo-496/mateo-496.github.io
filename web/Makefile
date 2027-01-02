#   make -C web ENGINE=/path/to/hnefatafl/engine
#
# compiles the engine for the web page (needs Emscripten: sudo dnf install emscripten).
# Then copy web/build/hnefatafl-engine.js to assets/js/. The networks are read by the
# page, without compiling: the files named by data-brandubh and
# data-copenhagen at the top of src/content/projects/hnefatafl.md. A variant with no
# file is played with the handwritten formula.

EMCC   ?= emcc
ENGINE ?= ../engine
FLAGS := -std=c++20 -O3 -msimd128 -fwasm-exceptions -Wall -Wextra -I$(ENGINE) \
         -lembind -sMODULARIZE -sEXPORT_NAME=createHnefatafl -sSINGLE_FILE \
         -sALLOW_MEMORY_GROWTH -sENVIRONMENT=worker,node \
         -sEXPORTED_RUNTIME_METHODS=FS -sFORCE_FILESYSTEM

build/hnefatafl-engine.js: bindings.cpp player.hpp worker.js $(wildcard $(ENGINE)/*.hpp)
	@mkdir -p build
	$(EMCC) $(FLAGS) bindings.cpp --extern-post-js worker.js -o $@

.PHONY: clean
clean:
	rm -rf build
