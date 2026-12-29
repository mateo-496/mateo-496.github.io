#   make -C web        compile the engine for the web page (needs Emscripten:
#                      sudo dnf install emscripten)
#
# Then copy web/build/hnefatafl-engine.js to assets/js/ in the website, and the
# network to assets/data/hnefatafl-network.txt.

EMCC  ?= emcc
FLAGS := -std=c++20 -O3 -msimd128 -fwasm-exceptions -Wall -Wextra -I../engine \
         -lembind -sMODULARIZE -sEXPORT_NAME=createHnefatafl -sSINGLE_FILE \
         -sALLOW_MEMORY_GROWTH -sENVIRONMENT=worker,node \
         -sEXPORTED_RUNTIME_METHODS=FS -sFORCE_FILESYSTEM

build/hnefatafl-engine.js: bindings.cpp player.hpp worker.js $(wildcard ../engine/*.hpp)
	@mkdir -p build
	$(EMCC) $(FLAGS) bindings.cpp --extern-post-js worker.js -o $@

.PHONY: clean
clean:
	rm -rf build
