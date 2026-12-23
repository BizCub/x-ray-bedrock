import { BlockVolume, CommandPermissionLevel, EquipmentSlot, system, world } from "@minecraft/server";

const enabledKey = "bizcub:x_ray_enabled";
const mapId = "minecraft:filled_map";
const targets = new Map([
    ["minecraft:overworld", [
        "minecraft:stone", "minecraft:granite", "minecraft:diorite", "minecraft:andesite",
        "minecraft:tuff", "minecraft:deepslate", "minecraft:gravel"
    ]],
    ["minecraft:nether", [
        "minecraft:netherrack", "minecraft:basalt", "minecraft:blackstone",
        "minecraft:magma", "minecraft:gravel"
    ]]
]);

function isEnabled() {
    return world.getDynamicProperty(enabledKey) !== false;
}

system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
    customCommandRegistry.registerCommand({
        name: "bizcub:x_ray",
        description: "commands.bizcub.x_ray.description",
        permissionLevel: CommandPermissionLevel.Any,
        cheatsRequired: false
    }, () => {
        system.run(() => {
            const enabled = !isEnabled();
            world.setDynamicProperty(enabledKey, enabled);
            world.sendMessage({ translate: enabled ? "bizcub.x_ray.on" : "bizcub.x_ray.off" });
        });
        return undefined;
    });
});

system.runInterval(() => {
    if (!isEnabled()) return;
    for (const player of world.getAllPlayers()) {
        const dimension = player.dimension;
        const includeTypes = targets.get(dimension.id);
        if (!includeTypes) continue;
        const equipment = player.getComponent("minecraft:equippable");
        if (!equipment || (equipment.getEquipment(EquipmentSlot.Mainhand)?.typeId !== mapId
            && equipment.getEquipment(EquipmentSlot.Offhand)?.typeId !== mapId)) continue;

        const { x, y, z } = player.location;
        const { min, max } = dimension.heightRange;
        const bottom = Math.max(Math.floor(y), min);
        const top = Math.min(Math.floor(y) + 5, max - 1);
        if (bottom > top) continue;

        const volume = new BlockVolume(
            { x: Math.floor(x) - 5, y: bottom, z: Math.floor(z) - 5 },
            { x: Math.floor(x) + 5, y: top, z: Math.floor(z) + 5 }
        );
        dimension.fillBlocks(volume, "minecraft:air", {
            blockFilter: { includeTypes },
            ignoreChunkBoundErrors: true
        });
    }
}, 1);
