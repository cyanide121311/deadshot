
import React, { useRef, useEffect, useState } from 'react';
// FIX: Import Phaser to resolve 'Cannot find namespace Phaser' errors and provide proper types.
import Phaser from 'phaser';

class Bullet extends Phaser.Physics.Arcade.Sprite {
    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, 'bullet');
    }

    fire(x: number, y: number, angle: number) {
        this.body.reset(x, y);
        this.setActive(true);
        this.setVisible(true);
        
        const speed = 1000;
        this.scene.physics.velocityFromRotation(angle, speed, this.body.velocity);
    }

    preUpdate(time: number, delta: number) {
        super.preUpdate(time, delta);

        if (this.y <= -50 || this.y >= this.scene.scale.height + 50 || this.x <= -50 || this.x >= this.scene.scale.width + 50) {
            this.setActive(false);
            this.setVisible(false);
        }
    }
}

class Bullets extends Phaser.Physics.Arcade.Group {
    constructor(scene: Phaser.Scene) {
        super(scene.physics.world, scene);

        this.createMultiple({
            frameQuantity: 50,
            key: 'bullet',
            active: false,
            visible: false,
            classType: Bullet
        });
    }

    fireBullet(x: number, y: number, angle: number) {
        const bullet = this.getFirstDead(false) as Bullet;
        if (bullet) {
            bullet.fire(x, y, angle);
        }
    }
}

class MainScene extends Phaser.Scene {
    private player!: Phaser.Physics.Arcade.Sprite;
    private cursors!: { [key: string]: Phaser.Input.Keyboard.Key };
    private enemies!: Phaser.Physics.Arcade.Group;
    private bullets!: Bullets;
    private lastFired: number = 0;
    private setScore!: (score: number) => void;
    private score: number = 0;

    constructor() {
        super({ key: 'MainScene' });
    }

    preload() {
        // Create textures dynamically
        this.textures.generate('player', {
            data: [
                '..8..',
                '.888.',
                '88888',
                '.8.8.'
            ],
            pixelWidth: 8,
            // FIX: Cast palette to 'any' to bypass overly strict Phaser TypeScript definitions.
            palette: {
                '8': '#00ffff' // Cyan
            } as any
        });

        this.textures.generate('enemy', {
            data: [
                'e.e',
                '.e.',
                'e.e'
            ],
            pixelWidth: 6,
            // FIX: Cast palette to 'any' to bypass overly strict Phaser TypeScript definitions.
             palette: {
                'e': '#ff00ff' // Magenta
            } as any
        });

        this.textures.generate('bullet', {
            data: ['2'],
            pixelWidth: 6,
            // FIX: Cast palette to 'any' to bypass overly strict Phaser TypeScript definitions.
            palette: { '2': '#ffff00' } as any // Yellow
        });
    }

    create() {
        this.setScore = this.registry.get('setScore');
        this.setScore(this.score);

        this.cameras.main.setBackgroundColor('#0d0d0d');

        // Draw grid background
        const graphics = this.add.graphics({ lineStyle: { width: 1, color: 0x222222 } });
        const gridSize = 50;
        for (let i = 0; i < this.scale.width / gridSize; i++) {
            graphics.moveTo(i * gridSize, 0);
            graphics.lineTo(i * gridSize, this.scale.height);
        }
        for (let j = 0; j < this.scale.height / gridSize; j++) {
            graphics.moveTo(0, j * gridSize);
            graphics.lineTo(this.scale.width, j * gridSize);
        }
        graphics.strokePath();

        this.player = this.physics.add.sprite(this.scale.width / 2, this.scale.height / 2, 'player').setScale(2);
        this.player.setCollideWorldBounds(true);
        this.player.setDamping(true);
        this.player.setDrag(0.95);
        this.player.setMaxVelocity(400);

        this.cursors = this.input.keyboard.addKeys('W,S,A,D') as { [key: string]: Phaser.Input.Keyboard.Key };

        this.bullets = new Bullets(this);
        
        this.enemies = this.physics.add.group({
            key: 'enemy',
            repeat: 5,
            setXY: { x: 12, y: 100, stepX: 70 }
        });
        
        this.enemies.children.iterate((child) => {
            const enemy = child as Phaser.Physics.Arcade.Sprite;
            enemy.setScale(2.5);
            this.resetEnemyPosition(enemy);
            return true;
        });

        this.time.addEvent({
            delay: 1000,
            callback: this.spawnEnemy,
            callbackScope: this,
            loop: true
        });

        this.physics.add.collider(this.bullets, this.enemies, (bullet, enemy) => {
            (bullet as Phaser.Physics.Arcade.Sprite).setActive(false);
            (bullet as Phaser.Physics.Arcade.Sprite).setVisible(false);
            this.resetEnemyPosition(enemy as Phaser.Physics.Arcade.Sprite);
            this.score += 10;
            this.setScore(this.score);
            this.cameras.main.shake(50, 0.005);
        });

        this.physics.add.collider(this.player, this.enemies, (player, enemy) => {
            this.resetEnemyPosition(enemy as Phaser.Physics.Arcade.Sprite);
            this.score = Math.max(0, this.score - 50);
            this.setScore(this.score);
            this.cameras.main.shake(200, 0.02);
            // Flash player red
            this.player.setTint(0xff0000);
            this.time.delayedCall(200, () => {
                this.player.clearTint();
            });
        });
        
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            // handled in update for rate limiting
        });
    }
    
    resetEnemyPosition(enemy: Phaser.Physics.Arcade.Sprite) {
        const side = Phaser.Math.Between(0, 3);
        let x, y;
        switch(side) {
            case 0: // top
                x = Phaser.Math.Between(0, this.scale.width);
                y = -50;
                break;
            case 1: // right
                x = this.scale.width + 50;
                y = Phaser.Math.Between(0, this.scale.height);
                break;
            case 2: // bottom
                x = Phaser.Math.Between(0, this.scale.width);
                y = this.scale.height + 50;
                break;
            case 3: // left
                x = -50;
                y = Phaser.Math.Between(0, this.scale.height);
                break;
        }
        enemy.setPosition(x, y);
        enemy.setActive(true);
        enemy.setVisible(true);
        this.physics.moveToObject(enemy, this.player, Phaser.Math.Between(50, 150));
    }

    spawnEnemy() {
        const enemy = this.enemies.getFirstDead(true, 0, 0, 'enemy');
        if (enemy) {
            enemy.setScale(2.5);
            this.resetEnemyPosition(enemy);
        }
    }

    update(time: number, delta: number) {
        // Player rotation
        const pointer = this.input.activePointer;
        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
        this.player.setRotation(angle + Math.PI / 2);

        // Player movement (WASD strafing)
        const acceleration = 800;
        let accelerationX = 0;
        let accelerationY = 0;

        if (this.cursors.A.isDown) {
            accelerationX = -1;
        } else if (this.cursors.D.isDown) {
            accelerationX = 1;
        }

        if (this.cursors.W.isDown) {
            accelerationY = -1;
        } else if (this.cursors.S.isDown) {
            accelerationY = 1;
        }
        
        const accelVector = new Phaser.Math.Vector2(accelerationX, accelerationY).normalize().scale(acceleration);
        this.player.setAcceleration(accelVector.x, accelVector.y);

        // Shooting
        if (this.input.manager.activePointer.isDown && time > this.lastFired) {
            this.bullets.fireBullet(this.player.x, this.player.y, this.player.rotation - Math.PI/2);
            this.lastFired = time + 100; // Fire rate
        }

        // Make enemies face the player
        this.enemies.children.each((enemy) => {
            const typedEnemy = enemy as Phaser.Physics.Arcade.Sprite;
            if (typedEnemy.active) {
                const enemyAngle = Phaser.Math.Angle.Between(typedEnemy.x, typedEnemy.y, this.player.x, this.player.y);
                typedEnemy.setRotation(enemyAngle + Math.PI / 2);
            }
            return true;
        });
    }
}


const Game: React.FC = () => {
    const gameRef = useRef<HTMLDivElement>(null);
    const [score, setScore] = useState(0);

    useEffect(() => {
        if (!gameRef.current) return;

        const config: Phaser.Types.Core.GameConfig = {
            type: Phaser.AUTO,
            width: window.innerWidth,
            height: window.innerHeight,
            parent: gameRef.current,
            physics: {
                default: 'arcade',
                arcade: {
                    // FIX: Gravity for arcade physics requires a Vector2Like object with both x and y properties.
                    gravity: { x: 0, y: 0 },
                    debug: false
                }
            },
            scene: MainScene,
            scale: {
                mode: Phaser.Scale.RESIZE,
                autoCenter: Phaser.Scale.CENTER_BOTH
            }
        };

        const game = new Phaser.Game(config);
        game.registry.set('setScore', setScore);


        return () => {
            game.registry.remove('setScore');
            game.destroy(true);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="w-full h-full relative">
            <div ref={gameRef} className="w-full h-full" />
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 text-center">
                <p className="text-xl text-gray-400">SCORE</p>
                <p className="text-5xl font-bold text-yellow-400 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">{score}</p>
            </div>
        </div>
    );
};

export default Game;
