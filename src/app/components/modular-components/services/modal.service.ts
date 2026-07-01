import {
  Injectable,
  ComponentFactoryResolver,
  Injector,
  ApplicationRef,
  ComponentRef,
} from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  constructor(
    private resolver: ComponentFactoryResolver,
    private injector: Injector,
    private appRef: ApplicationRef,
  ) {}

  open(component: any, inputs: Record<string, any> = {}): ComponentRef<any> {
    const factory = this.resolver.resolveComponentFactory(component);
    const componentRef = factory.create(this.injector);
    const t = componentRef.instance as any;
    Object.keys(inputs).forEach((key) => (t[key] = inputs[key]));
    this.appRef.attachView(componentRef.hostView);
    document.body.appendChild(componentRef.location.nativeElement);
    return componentRef;
  }

  // open(component: any, inputs: Record<string,any> = {}): ComponentRef<any> {
  //   const factory = this.resolver.resolveComponentFactory(component);
  //   const componentRef = factory.create(this.injector);
  //   const t = componentRef.instance as any;

  //   Object.keys(inputs).forEach(key => (t[key] = inputs[key]));

  //   this.appRef.attachView(componentRef.hostView);

  //   const backdrop = document.createElement('div');
  //   backdrop.classList.add('modal-backdrop');

  //   const container = document.createElement('div');
  //   container.classList.add('modal-container');

  //   container.appendChild(componentRef.location.nativeElement)
  //   backdrop.appendChild(container)
  //   document.body.appendChild(backdrop)

  //   backdrop.addEventListener('click', (event) => {
  //     if(event.target == backdrop) {
  //       this.close(componentRef, backdrop)
  //     }
  //   })

  //   return componentRef
  // }

  close(componentRef: ComponentRef<any>, backdrop?: HTMLElement): void {
    this.appRef.detachView(componentRef.hostView);
    componentRef.destroy();
    if (backdrop && backdrop.parentNode) {
      backdrop.parentNode.removeChild(backdrop);
    }
  }
}
