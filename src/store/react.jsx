import React, { useEffect, useState } from 'react';

export function useStore(store) {
  const [value, setValue] = useState(store.get);
  // The store can change between the first render and the effect running.
  useEffect(() => {
    setValue(store.get());
    return store.subscribe(setValue);
  }, [store]);
  return value;
}

export const withStore = (store, propName) => (Component) =>
  class WithStore extends React.Component {
    static displayName = `WithStore(${
      Component.displayName || Component.name || 'Component'
    })`;

    state = { value: store.get() };

    componentDidMount() {
      this.unsubscribe = store.subscribe((value) => this.setState({ value }));
      this.setState({ value: store.get() });
    }

    componentWillUnmount() {
      this.unsubscribe();
    }

    render() {
      return (
        <Component {...this.props} {...{ [propName]: this.state.value }} />
      );
    }
  };
