// Gets the truck ready, then lets the CSS animations run once its pictures have loaded.
{
  const scene = document.querySelector('.scene')
  const truck = scene.querySelector('.truck')
  const colors = ['#f4a9b0', '#c4b3df', '#8fcabb', '#f3cf73', '#e07f78']
  const between = (min, max) => min + Math.random() * (max - min)

  // Sprinkles shaken off the roof cone when the truck brakes. They stay where they land on the road.
  for (let i = 0; i < 44; i++) {
    const sprinkle = document.createElement('i')
    sprinkle.className = 'sprinkle'
    sprinkle.style.background = colors[i % colors.length]
    sprinkle.style.setProperty('--x', between(-0.38, 0.72).toFixed(3))
    sprinkle.style.setProperty('--up', between(0.04, 0.17).toFixed(3))
    sprinkle.style.setProperty('--land', between(0.52, 0.6).toFixed(3))
    sprinkle.style.setProperty('--spin', `${Math.round(between(-500, 500))}deg`)
    sprinkle.style.setProperty('--wait', `${between(0, 0.3).toFixed(2)}s`)
    truck.prepend(sprinkle)
  }

  const loaded = Promise.allSettled([...scene.querySelectorAll('img')].map(image => image.decode()))
  const patience = new Promise(resolve => setTimeout(resolve, 4000))
  Promise.race([loaded, patience]).then(() => {
    // Start just past the right edge of the screen, whatever its width.
    const parked = scene.getBoundingClientRect().left + truck.offsetLeft
    scene.style.setProperty('--k', ((innerWidth - parked) / truck.offsetWidth).toFixed(3))
    scene.classList.remove('waiting')
  })
}
