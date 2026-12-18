{
	description = "scotus-helper development shell";

	inputs = {
		nixpkgs.url = "github:NixOS/nixpkgs/nixos-25.11";
		flake-utils.url = "github:numtide/flake-utils";
	};

	outputs = { nixpkgs, flake-utils, ... }:
		flake-utils.lib.eachDefaultSystem (
			system:
			let
				pkgs = import nixpkgs { inherit system; };
			in
			{
				devShells.default = pkgs.mkShell {
					packages = with pkgs; [
						nodejs
						python3
						gnumake
						gcc
						pkg-config
						docker
						sqlitebrowser
						shellcheck
					];
				};
			}
		);
}
