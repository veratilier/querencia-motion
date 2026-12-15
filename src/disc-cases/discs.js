// 离线演示只使用曲名和艺人。接入自己的数据时可传 cover 覆盖默认盘面。
const songs = [
  ['Back in Black', 'AC/DC'],
  ['Bad Moon Rising', 'Creedence Clearwater Revival'],
  ['Carry On Wayward Son', 'Kansas'],
  ['Knockin’ on Heaven’s Door', 'Bob Dylan'],
  ['Night Moves', 'Bob Seger'],
  ['Ramble On', 'Led Zeppelin'],
  ['The Chain', 'Fleetwood Mac'],
  ['Simple Man', 'Lynyrd Skynyrd'],
  ['A Horse with No Name', 'America'],
  ['Dream On', 'Aerosmith'],
  ['Wanted Dead or Alive', 'Bon Jovi'],
  ['Heat of the Moment', 'Asia'],
];
export const playlists = [
  ['Midnight Run', '#595079', [8, 10, 6, 5, 4]],
  ['The Bunker', '#845f43', [11, 5, 3, 1, 9]],
  ['Somewhere on I-80', null, [0, 1, 2, 3, 4]],
  ['Night Drive', '#476770', [6, 4, 8, 3, 7, 9, 5]],
  ['Lawrence, Kansas', '#854e4d', [2, 10, 7, 6, 1]],
].map(([title, tint, indices], index) => ({
  id: 'mix-' + index,
  title,
  artist: 'Querencia',
  tint,
  design: tint ? 'ward' : 'halo',
  tracks: indices.map((id, i) => ({
    id,
    title: songs[id][0],
    artist: songs[id][1],
    design: i === 2 && !tint ? 'halo' : 'ward',
    tint: i === 2 ? tint : null,
  })),
}));
