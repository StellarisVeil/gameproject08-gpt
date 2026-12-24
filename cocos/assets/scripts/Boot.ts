/** 场景入口：挂在 Main 场景的 Game 节点上，等贴图加载完再把界面挂起来。 */

import { _decorator, Component, Node, UITransform } from 'cc';
import { App } from './App';
import { preload } from './Art';
import { DESIGN_H, DESIGN_W } from './Data';
import { box } from './Ui';

const { ccclass } = _decorator;

@ccclass('Boot')
export class Boot extends Component {
    private app: App | null = null;

    start() {
        const parent = this.node;
        const ut = parent.getComponent(UITransform) || parent.addComponent(UITransform);
        ut.setContentSize(DESIGN_W, DESIGN_H);

        preload().then(() => {
            const root = box(parent, 'GameRoot', 0, 0, DESIGN_W, DESIGN_H);
            this.app = new App(this);
            this.app.mount(root);
            console.log('[Qixia] 启动完成');
        });
    }
}